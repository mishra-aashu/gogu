import { useCallback, useEffect, useRef, useState } from 'react';
import type { SessionPhase } from '../types/matchmaking';

export type NetworkQuality = 'good' | 'fair' | 'poor' | 'offline';

export interface NetworkMetrics {
  isOnline: boolean;
  quality: NetworkQuality;
  isSlow: boolean;
  rttMs: number | null;
  packetLossPct: number | null;
  videoBitrateKbps: number | null;
  downlinkMbps: number | null;
  effectiveType: string | null;
  videoTier: 'HD' | 'Balanced' | 'Data Saver';
  history: number[]; // Recent latency samples for mini sparkline
}

interface NetworkInformationLike extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

function getNavigatorConnection(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

function classifyQuality(
  isOnline: boolean,
  rttMs: number | null,
  packetLossPct: number | null,
  effectiveType: string | null,
  downlinkMbps: number | null
): NetworkQuality {
  if (!isOnline) return 'offline';

  if (
    effectiveType === 'slow-2g' ||
    effectiveType === '2g' ||
    (downlinkMbps !== null && downlinkMbps < 0.7) ||
    (rttMs !== null && rttMs >= 350) ||
    (packetLossPct !== null && packetLossPct >= 6)
  ) {
    return 'poor';
  }

  if (
    effectiveType === '3g' ||
    (downlinkMbps !== null && downlinkMbps < 2.2) ||
    (rttMs !== null && rttMs >= 150) ||
    (packetLossPct !== null && packetLossPct >= 2)
  ) {
    return 'fair';
  }

  return 'good';
}

export async function applyAdaptiveVideoQuality(
  pc: RTCPeerConnection | null,
  quality: NetworkQuality,
  forceDataSaver: boolean
) {
  if (!pc || pc.connectionState === 'closed') return;

  const targetTier: 'low' | 'medium' | 'high' =
    forceDataSaver || quality === 'poor' || quality === 'offline'
      ? 'low'
      : quality === 'fair'
        ? 'medium'
        : 'high';

  const maxBitrate =
    targetTier === 'low'
      ? 180_000
      : targetTier === 'medium'
        ? 480_000
        : 1_200_000;
  const scaleDown = targetTier === 'low' ? 2 : targetTier === 'medium' ? 1.35 : 1;
  const maxFramerate = targetTier === 'low' ? 15 : targetTier === 'medium' ? 24 : 30;

  const senders = pc.getSenders();
  for (const sender of senders) {
    if (sender.track?.kind !== 'video') continue;
    try {
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      params.encodings[0] = {
        ...params.encodings[0],
        maxBitrate,
        maxFramerate,
        scaleResolutionDownBy: scaleDown,
      };
      await sender.setParameters(params);
    } catch {
      // Browser may reject parameter updates before negotiation completes
    }
  }
}

interface UseNetworkTracerOptions {
  phase: SessionPhase;
  getPeerConnection: () => RTCPeerConnection | null;
}

export function useNetworkTracer({
  phase,
  getPeerConnection,
}: UseNetworkTracerOptions) {
  const [dataSaver, setDataSaver] = useState<boolean>(() => {
    const conn = getNavigatorConnection();
    return Boolean(conn?.saveData);
  });

  const [metrics, setMetrics] = useState<NetworkMetrics>(() => {
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const conn = getNavigatorConnection();
    const effectiveType = conn?.effectiveType ?? null;
    const downlinkMbps = typeof conn?.downlink === 'number' ? conn.downlink : null;
    const rttMs = typeof conn?.rtt === 'number' && conn.rtt > 0 ? conn.rtt : null;
    const quality = classifyQuality(
      isOnline,
      rttMs,
      null,
      effectiveType,
      downlinkMbps
    );

    return {
      isOnline,
      quality,
      isSlow: quality === 'poor' || quality === 'offline',
      rttMs,
      packetLossPct: null,
      videoBitrateKbps: null,
      downlinkMbps,
      effectiveType,
      videoTier: quality === 'poor' ? 'Data Saver' : quality === 'fair' ? 'Balanced' : 'HD',
      history: rttMs !== null ? [rttMs] : [],
    };
  });

  const prevBytesRef = useRef<{ bytes: number; ts: number } | null>(null);
  const lastTierRef = useRef<string>('');

  const sampleNetwork = useCallback(async () => {
    const isOnline = navigator.onLine;
    const conn = getNavigatorConnection();
    const effectiveType = conn?.effectiveType ?? null;
    const downlinkMbps = typeof conn?.downlink === 'number' ? conn.downlink : null;

    let rttMs: number | null =
      typeof conn?.rtt === 'number' && conn.rtt > 0 ? Math.round(conn.rtt) : null;
    let packetLossPct: number | null = null;
    let videoBitrateKbps: number | null = null;

    const pc = getPeerConnection();
    if (isOnline && pc && phase === 'connected') {
      try {
        const stats = await pc.getStats();
        let activeCandidatePairId: string | null = null;
        let totalReceived = 0;
        let totalLost = 0;
        let inboundVideoBytes = 0;
        let inboundTimestamp = 0;

        stats.forEach((report) => {
          if (report.type === 'transport' && 'selectedCandidatePairId' in report) {
            activeCandidatePairId = String(report.selectedCandidatePairId ?? '');
          }
        });

        stats.forEach((report) => {
          if (
            report.type === 'candidate-pair' &&
            ((activeCandidatePairId && report.id === activeCandidatePairId) ||
              ('nominated' in report && report.nominated && report.state === 'succeeded'))
          ) {
            if (typeof report.currentRoundTripTime === 'number') {
              rttMs = Math.round(report.currentRoundTripTime * 1000);
            }
          }

          if (report.type === 'inbound-rtp' && report.kind === 'video') {
            if (typeof report.packetsReceived === 'number') {
              totalReceived += report.packetsReceived;
            }
            if (typeof report.packetsLost === 'number' && report.packetsLost > 0) {
              totalLost += report.packetsLost;
            }
            if (typeof report.bytesReceived === 'number') {
              inboundVideoBytes += report.bytesReceived;
              inboundTimestamp = report.timestamp;
            }
          }
        });

        const totalPackets = totalReceived + totalLost;
        if (totalPackets > 0) {
          packetLossPct = Number(((totalLost / totalPackets) * 100).toFixed(1));
        }

        if (inboundVideoBytes > 0 && inboundTimestamp > 0) {
          const prev = prevBytesRef.current;
          if (prev && inboundTimestamp > prev.ts && inboundVideoBytes >= prev.bytes) {
            const elapsedSec = (inboundTimestamp - prev.ts) / 1000;
            if (elapsedSec > 0.2) {
              videoBitrateKbps = Math.round(
                ((inboundVideoBytes - prev.bytes) * 8) / 1000 / elapsedSec
              );
            }
          }
          prevBytesRef.current = {
            bytes: inboundVideoBytes,
            ts: inboundTimestamp,
          };
        }
      } catch {
        // Ignore transient getStats error during teardown
      }
    } else {
      prevBytesRef.current = null;
    }

    const quality = classifyQuality(
      isOnline,
      rttMs,
      packetLossPct,
      effectiveType,
      downlinkMbps
    );

    const videoTier: NetworkMetrics['videoTier'] =
      dataSaver || quality === 'poor' || quality === 'offline'
        ? 'Data Saver'
        : quality === 'fair'
          ? 'Balanced'
          : 'HD';

    const tierKey = `${quality}:${dataSaver}`;
    if (pc && phase === 'connected' && lastTierRef.current !== tierKey) {
      lastTierRef.current = tierKey;
      void applyAdaptiveVideoQuality(pc, quality, dataSaver);
    }

    setMetrics((prev) => ({
      isOnline,
      quality,
      isSlow: quality === 'poor' || quality === 'offline',
      rttMs,
      packetLossPct,
      videoBitrateKbps,
      downlinkMbps,
      effectiveType,
      videoTier,
      history:
        rttMs !== null
          ? [...prev.history.slice(-11), rttMs]
          : prev.history,
    }));
  }, [dataSaver, getPeerConnection, phase]);

  useEffect(() => {
    void sampleNetwork();

    const intervalMs = phase === 'connected' || phase === 'connecting' ? 2000 : 5000;
    const timer = window.setInterval(() => {
      void sampleNetwork();
    }, intervalMs);

    const onNetworkEvent = () => {
      void sampleNetwork();
    };

    window.addEventListener('online', onNetworkEvent);
    window.addEventListener('offline', onNetworkEvent);
    const conn = getNavigatorConnection();
    conn?.addEventListener?.('change', onNetworkEvent);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', onNetworkEvent);
      window.removeEventListener('offline', onNetworkEvent);
      conn?.removeEventListener?.('change', onNetworkEvent);
    };
  }, [phase, sampleNetwork]);

  // Apply quality parameters immediately when Data Saver is toggled mid-call
  useEffect(() => {
    const pc = getPeerConnection();
    if (pc && phase === 'connected') {
      void applyAdaptiveVideoQuality(pc, metrics.quality, dataSaver);
    }
  }, [dataSaver, getPeerConnection, metrics.quality, phase]);

  return {
    metrics,
    dataSaver,
    setDataSaver,
  };
}
