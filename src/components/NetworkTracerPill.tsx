import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Gauge,
  WifiOff,
  Zap,
} from 'lucide-react';
import type { NetworkMetrics, NetworkQuality } from '../hooks/useNetworkTracer';

function SignalMeterIcon({
  quality,
  className = 'h-[18px] w-[18px]',
}: {
  quality: NetworkQuality;
  className?: string;
}) {
  if (quality === 'offline') {
    return <WifiOff className={`${className} text-rose-500`} />;
  }

  const activeBars = quality === 'good' ? 3 : quality === 'fair' ? 2 : 1;
  const activeColor =
    quality === 'good'
      ? '#10b981'
      : quality === 'fair'
        ? '#f59e0b'
        : '#f43f5e';

  return (
    <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden="true">
      <rect
        x="2"
        y="10.5"
        width="3.2"
        height="5.5"
        rx="1.2"
        fill={activeBars >= 1 ? activeColor : 'currentColor'}
        fillOpacity={activeBars >= 1 ? 1 : 0.25}
      />
      <rect
        x="7.4"
        y="6.5"
        width="3.2"
        height="9.5"
        rx="1.2"
        fill={activeBars >= 2 ? activeColor : 'currentColor'}
        fillOpacity={activeBars >= 2 ? 1 : 0.25}
      />
      <rect
        x="12.8"
        y="2.5"
        width="3.2"
        height="13.5"
        rx="1.2"
        fill={activeBars >= 3 ? activeColor : 'currentColor'}
        fillOpacity={activeBars >= 3 ? 1 : 0.25}
      />
    </svg>
  );
}

interface NetworkTracerPillProps {
  metrics: NetworkMetrics;
  connectionInfo: string;
  dataSaver: boolean;
  onToggleDataSaver: () => void;
}

export function NetworkTracerPill({
  metrics,
  connectionInfo,
  dataSaver,
  onToggleDataSaver,
}: NetworkTracerPillProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const qualityLabel =
    metrics.quality === 'offline'
      ? 'Offline'
      : metrics.quality === 'poor'
        ? 'Slow'
        : metrics.quality === 'fair'
          ? 'Fair'
          : 'Fast';

  const qualityStyles =
    metrics.quality === 'offline'
      ? 'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300'
      : metrics.quality === 'poor'
        ? 'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300'
        : metrics.quality === 'fair'
          ? 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-200'
          : 'border-slate-900/10 bg-white/85 text-slate-800 dark:border-white/12 dark:bg-slate-900/80 dark:text-slate-100';

  const maxSample = Math.max(...metrics.history, 120);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Inspect live network speed & quality"
        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-semibold shadow-sm backdrop-blur-xl transition hover:brightness-105 active:scale-95 sm:h-11 sm:w-auto sm:gap-2 sm:rounded-2xl sm:px-4 sm:text-sm ${qualityStyles}`}
      >
        <SignalMeterIcon quality={metrics.quality} />
        <span className="font-mono-tech hidden text-xs font-semibold sm:inline">
          {metrics.isOnline ? `${qualityLabel}` : 'Offline'}
          {metrics.rttMs !== null && metrics.isOnline
            ? ` · ${metrics.rttMs}ms`
            : ''}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(18rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-900/12 bg-white p-4 shadow-2xl shadow-slate-950/20 ring-1 ring-black/5 dark:border-white/15 dark:bg-[#0d1322] dark:shadow-black/80 dark:ring-white/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Connection Tracer
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Status: {connectionInfo}
              </p>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                metrics.quality === 'good'
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                  : metrics.quality === 'fair'
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
              }`}
            >
              {qualityLabel}
            </span>
          </div>

          {/* Live Latency Sparkline */}
          {metrics.history.length > 1 && (
            <div className="mt-3 flex h-10 items-end gap-1 rounded-xl border border-slate-900/8 bg-slate-100/70 px-2 py-1.5 dark:border-white/8 dark:bg-slate-950/60">
              {metrics.history.map((val, idx) => {
                const heightPct = Math.max(
                  18,
                  Math.min(100, Math.round((val / maxSample) * 100))
                );
                const barColor =
                  val >= 350
                    ? 'bg-rose-500'
                    : val >= 150
                      ? 'bg-amber-400'
                      : 'bg-emerald-400';
                return (
                  <span
                    key={`${idx}-${val}`}
                    style={{ height: `${heightPct}%` }}
                    title={`${val} ms`}
                    className={`flex-1 rounded-sm transition-all ${barColor}`}
                  />
                );
              })}
            </div>
          )}

          {/* Metric Grid */}
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-slate-900/8 bg-slate-100/60 p-2.5 dark:border-white/8 dark:bg-slate-950/50">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                <Gauge className="h-3 w-3 text-cyan-500" />
                <span>Latency</span>
              </div>
              <p className="font-mono-tech mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {metrics.rttMs !== null ? `${metrics.rttMs} ms` : '--'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-900/8 bg-slate-100/60 p-2.5 dark:border-white/8 dark:bg-slate-950/50">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                <ArrowDownUp className="h-3 w-3 text-emerald-500" />
                <span>Speed</span>
              </div>
              <p className="font-mono-tech mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {metrics.videoBitrateKbps !== null
                  ? `${metrics.videoBitrateKbps} kbps`
                  : metrics.downlinkMbps !== null
                    ? `${metrics.downlinkMbps} Mbps`
                    : '--'}
              </p>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              Loss:{' '}
              <strong className="font-mono-tech text-slate-800 dark:text-slate-200">
                {metrics.packetLossPct !== null
                  ? `${metrics.packetLossPct}%`
                  : '0%'}
              </strong>
            </span>
            <span>
              Video:{' '}
              <strong className="font-mono-tech text-slate-800 dark:text-slate-200">
                {metrics.videoTier}
              </strong>
            </span>
          </div>

          {/* Data Saver / Slow Internet Toggle */}
          <button
            type="button"
            onClick={onToggleDataSaver}
            className={`mt-3 flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              dataSaver
                ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-700 dark:text-cyan-200'
                : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              <span>Low-Data Video Saver</span>
            </span>
            <span className="font-mono-tech text-[10px] uppercase">
              {dataSaver ? 'ON' : 'AUTO'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
