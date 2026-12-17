import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  ChatMessage,
  GenderOption,
  MatchRow,
  ProfileRow,
  SessionPhase,
  SignalType,
  WebRtcSignalRow,
} from '../types/matchmaking';

const DEFAULT_STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
];

const ICE_CACHE_WITH_TURN_MS = 6 * 60 * 60 * 1000;
const ICE_CACHE_STUN_ONLY_MS = 60 * 1000;

let cachedIceServers: { servers: RTCIceServer[]; expiresAt: number } | null = null;
let iceServersInFlight: Promise<RTCIceServer[]> | null = null;

function getEnvFallbackIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [...DEFAULT_STUN_SERVERS];
  const urlsRaw = (import.meta.env.VITE_TURN_URLS as string | undefined)?.trim();
  if (urlsRaw) {
    const urls = urlsRaw
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
    if (urls.length > 0) {
      const server: RTCIceServer = { urls };
      const username = (import.meta.env.VITE_TURN_USERNAME as string | undefined)?.trim();
      const credential = (import.meta.env.VITE_TURN_CREDENTIAL as string | undefined)?.trim();
      if (username) server.username = username;
      if (credential) server.credential = credential;
      servers.push(server);
    }
  }
  return servers;
}

async function getIceServers(): Promise<RTCIceServer[]> {
  const now = Date.now();
  if (cachedIceServers && cachedIceServers.expiresAt > now) {
    return cachedIceServers.servers;
  }
  if (iceServersInFlight) {
    return iceServersInFlight;
  }

  iceServersInFlight = (async () => {
    const fallback = getEnvFallbackIceServers();
    let timeoutId: number | undefined;
    try {
      const timeoutPromise = new Promise<null>((resolve) => {
        timeoutId = window.setTimeout(() => resolve(null), 2500);
      });
      const invokePromise = supabase.functions
        .invoke<{ iceServers?: RTCIceServer[]; hasTurn?: boolean }>('turn-credentials')
        .then((res) => res)
        .catch(() => null);

      const result = await Promise.race([invokePromise, timeoutPromise]);
      const data = result && 'data' in result ? result.data : null;

      if (data && Array.isArray(data.iceServers) && data.iceServers.length > 0) {
        const merged = [...data.iceServers];
        if (!data.hasTurn && fallback.length > DEFAULT_STUN_SERVERS.length) {
          merged.push(...fallback.slice(DEFAULT_STUN_SERVERS.length));
        }
        const hasAnyTurn = Boolean(
          data.hasTurn || fallback.length > DEFAULT_STUN_SERVERS.length
        );
        cachedIceServers = {
          servers: merged,
          expiresAt:
            Date.now() + (hasAnyTurn ? ICE_CACHE_WITH_TURN_MS : ICE_CACHE_STUN_ONLY_MS),
        };
        return merged;
      }
    } catch {
      // Fallback safely to local STUN (+ optional env TURN) so matching never stalls
    } finally {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      iceServersInFlight = null;
    }

    cachedIceServers = {
      servers: fallback,
      expiresAt: Date.now() + ICE_CACHE_STUN_ONLY_MS,
    };
    return fallback;
  })();

  return iceServersInFlight;
}

type DataPacket =
  | { type: 'chat'; text: string }
  | { type: 'typing'; isTyping: boolean }
  | { type: 'hangup' };

const PROFILE_CACHE_KEY = 'gogu-profile-cache';

function readCachedProfile(): ProfileRow | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ProfileRow;
    if (parsed && typeof parsed.display_name === 'string' && typeof parsed.country_code === 'string') {
      return parsed;
    }
  } catch {
    // Ignore invalid cache
  }
  return null;
}

function writeCachedProfile(profile: ProfileRow | null) {
  if (typeof window === 'undefined') return;
  try {
    if (profile) {
      window.localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile));
    } else {
      window.localStorage.removeItem(PROFILE_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function formatConnectionError(err: unknown): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message: unknown }).message)
        : String(err ?? '');
  const lower = raw.toLowerCase();
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('err_cert') ||
    lower.includes('fetch')
  ) {
    return 'Network connection blocked or unavailable — check your Wi-Fi / login portal and tap Retry.';
  }
  return raw || 'Connection error — please retry.';
}

function hasBothLiveTracks(stream: MediaStream | null): boolean {
  if (!stream) return false;
  const hasVideo = stream
    .getVideoTracks()
    .some((t) => t.readyState === 'live' && t.enabled);
  const hasAudio = stream
    .getAudioTracks()
    .some((t) => t.readyState === 'live' && t.enabled);
  return hasVideo && hasAudio;
}

export function useOmegleMatch() {
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [anonymousAuthDisabled, setAnonymousAuthDisabled] = useState(false);
  const [profile, setProfile] = useState<ProfileRow | null>(() =>
    readCachedProfile()
  );
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileLoadFailed, setProfileLoadFailed] = useState(false);

  const [phase, setPhase] = useState<SessionPhase>('idle');
  const [activeMatch, setActiveMatch] = useState<MatchRow | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [mediaReady, setMediaReady] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [connectionInfo, setConnectionInfo] = useState<string>('Idle');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [strangerTyping, setStrangerTyping] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  const userIdRef = useRef<string | null>(null);
  const phaseRef = useRef<SessionPhase>('idle');
  const activeMatchRef = useRef<MatchRow | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const matchChannelRef = useRef<RealtimeChannel | null>(null);
  const signalChannelRef = useRef<RealtimeChannel | null>(null);
  const heartbeatTimerRef = useRef<number | null>(null);
  const matchPollTimerRef = useRef<number | null>(null);
  const signalPollTimerRef = useRef<number | null>(null);
  const disconnectGraceTimerRef = useRef<number | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const iceBatchTimerRef = useRef<number | null>(null);
  const iceBatchQueueRef = useRef<RTCIceCandidateInit[]>([]);
  const realtimeDegradedRef = useRef<boolean>(false);
  const autoNextTimerRef = useRef<number | null>(null);
  const autoNextTriggeredMatchIdRef = useRef<number | null>(null);
  const isStoppingRef = useRef<boolean>(false);
  const lastSearchPrefsRef = useRef<{
    interests: string[];
    strictInterests: boolean;
  }>({ interests: [], strictInterests: false });
  const startSearchRef = useRef<
    | ((
        interests: string[],
        strictInterests: boolean,
        options?: { preserveMessages?: boolean }
      ) => Promise<void>)
    | null
  >(null);
  const processedSignalsRef = useRef<Set<number>>(new Set());
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const markedConnectedRef = useRef<boolean>(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    activeMatchRef.current = activeMatch;
  }, [activeMatch]);

  const appendMessage = useCallback(
    (sender: ChatMessage['sender'], text: string) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          sender,
          text,
          timestamp: Date.now(),
        },
      ]);
    },
    []
  );

  const loadProfile = useCallback(async (uid: string) => {
    setProfileLoading(true);
    setProfileLoadFailed(false);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', uid)
        .maybeSingle();

      if (error) {
        setProfileLoadFailed(true);
        setAuthError(formatConnectionError(error));
        // Keep any cached profile instead of falsely prompting first-time setup
        setProfile((prev) => prev ?? readCachedProfile());
      } else {
        const loaded = (data as ProfileRow | null) ?? null;
        setProfile(loaded);
        writeCachedProfile(loaded);
      }
    } catch (err) {
      setProfileLoadFailed(true);
      setAuthError(formatConnectionError(err));
      setProfile((prev) => prev ?? readCachedProfile());
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const saveProfile = useCallback(
    async (
      displayName: string,
      countryCode: string,
      countryName: string,
      gender: GenderOption
    ): Promise<string | null> => {
      const uid = userIdRef.current;
      if (!uid) return 'Connection not ready yet. Check your internet and retry.';

      try {
        const { data, error } = await supabase
          .from('profiles')
          .upsert(
            {
              user_id: uid,
              display_name: displayName,
              country_code: countryCode,
              country_name: countryName,
              gender,
            },
            { onConflict: 'user_id' }
          )
          .select('*')
          .single();

        if (error) {
          return formatConnectionError(error);
        }

        const saved = data as ProfileRow;
        setProfile(saved);
        writeCachedProfile(saved);
        setProfileLoadFailed(false);
        setAuthError(null);
        return null;
      } catch (err) {
        return formatConnectionError(err);
      }
    },
    []
  );

  const ensureAuth = useCallback(async (): Promise<string | null> => {
    setAuthError(null);
    setAnonymousAuthDisabled(false);
    setProfileLoadFailed(false);

    try {
      const { data: sessionData, error: sessionErr } =
        await supabase.auth.getSession();
      if (sessionErr) {
        setAuthError(formatConnectionError(sessionErr));
        setAuthReady(true);
        setProfileLoading(false);
        return null;
      }

      if (sessionData.session?.user?.id) {
        const uid = sessionData.session.user.id;
        userIdRef.current = uid;
        setUserId(uid);
        setAuthReady(true);
        await loadProfile(uid);
        return uid;
      }

      const { data: anonData, error: anonErr } =
        await supabase.auth.signInAnonymously();
      if (anonErr) {
        const msg = anonErr.message.toLowerCase();
        if (msg.includes('anonymous') && msg.includes('disabled')) {
          setAnonymousAuthDisabled(true);
          setAuthError(anonErr.message);
        } else {
          setAuthError(formatConnectionError(anonErr));
        }
        setAuthReady(true);
        setProfileLoading(false);
        return null;
      }

      const uid = anonData.user?.id ?? null;
      userIdRef.current = uid;
      setUserId(uid);
      setAuthReady(true);
      if (uid) {
        await loadProfile(uid);
      } else {
        setProfileLoading(false);
      }
      return uid;
    } catch (err) {
      setAuthError(formatConnectionError(err));
      setAuthReady(true);
      setProfileLoading(false);
      return null;
    }
  }, [loadProfile]);

  useEffect(() => {
    void ensureAuth();
    const handleOnline = () => {
      if (!userIdRef.current || profileLoadFailed || authError) {
        void ensureAuth();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authError, ensureAuth, profileLoadFailed]);

  const ensureLocalMedia = useCallback(async (): Promise<MediaStream | null> => {
    if (localStreamRef.current && hasBothLiveTracks(localStreamRef.current)) {
      setMediaReady(true);
      setMediaError(null);
      return localStreamRef.current;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaReady(false);
      setMediaError('Camera and microphone are required to match.');
      return null;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      if (!hasBothLiveTracks(stream)) {
        stream.getTracks().forEach((t) => t.stop());
        setLocalStream(null);
        setMediaReady(false);
        setMediaError('Both camera and microphone must be active to match.');
        return null;
      }

      const handleTrackEnded = () => {
        if (!hasBothLiveTracks(localStreamRef.current)) {
          setMediaReady(false);
          setMediaError(
            'Camera or microphone turned off — enable both to continue matching.'
          );
          const current = activeMatchRef.current;
          if (current && current.status !== 'ended') {
            void supabase.rpc('end_match', { p_match_id: current.id });
          } else if (phaseRef.current === 'searching') {
            void supabase.rpc('leave_queue');
          }
          if (
            phaseRef.current === 'searching' ||
            phaseRef.current === 'connecting' ||
            phaseRef.current === 'connected'
          ) {
            setPhase('idle');
            setConnectionInfo('Idle');
            setActiveMatch(null);
            activeMatchRef.current = null;
          }
        }
      };

      stream.getTracks().forEach((track) => {
        track.onended = handleTrackEnded;
      });

      localStreamRef.current = stream;
      setLocalStream(stream);
      setMediaReady(true);
      setMediaError(null);
      return stream;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Camera and microphone access denied';
      setMediaReady(false);
      setMediaError(
        `${message} — camera and audio must be enabled to start matching.`
      );
      return null;
    }
  }, []);

  useEffect(() => {
    void ensureLocalMedia();
  }, [ensureLocalMedia]);

  const clearHeartbeat = useCallback(() => {
    if (heartbeatTimerRef.current !== null) {
      window.clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
    if (matchPollTimerRef.current !== null) {
      window.clearInterval(matchPollTimerRef.current);
      matchPollTimerRef.current = null;
    }
  }, []);

  const cleanupPeerOnly = useCallback(() => {
    if (typingTimeoutRef.current !== null) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (signalPollTimerRef.current !== null) {
      window.clearInterval(signalPollTimerRef.current);
      signalPollTimerRef.current = null;
    }
    if (disconnectGraceTimerRef.current !== null) {
      window.clearTimeout(disconnectGraceTimerRef.current);
      disconnectGraceTimerRef.current = null;
    }
    if (iceBatchTimerRef.current !== null) {
      window.clearTimeout(iceBatchTimerRef.current);
      iceBatchTimerRef.current = null;
    }
    iceBatchQueueRef.current = [];
    setStrangerTyping(false);

    if (signalChannelRef.current) {
      const ch = signalChannelRef.current;
      signalChannelRef.current = null;
      void supabase.removeChannel(ch);
    }

    if (dcRef.current) {
      dcRef.current.onopen = null;
      dcRef.current.onmessage = null;
      dcRef.current.onclose = null;
      dcRef.current.close();
      dcRef.current = null;
    }

    if (pcRef.current) {
      pcRef.current.ontrack = null;
      pcRef.current.onicecandidate = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.oniceconnectionstatechange = null;
      pcRef.current.ondatachannel = null;
      pcRef.current.close();
      pcRef.current = null;
    }

    processedSignalsRef.current.clear();
    pendingIceRef.current = [];
    markedConnectedRef.current = false;
    setRemoteStream(null);
  }, []);

  const clearAutoNext = useCallback(() => {
    if (autoNextTimerRef.current !== null) {
      window.clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
  }, []);

  const disconnectRealtimeIfIdle = useCallback(() => {
    if (supabase.getChannels().length === 0) {
      supabase.realtime.disconnect();
    }
  }, []);

  const cleanupChannels = useCallback(() => {
    clearAutoNext();
    clearHeartbeat();
    const pendingRemovals: Promise<unknown>[] = [];
    if (matchChannelRef.current) {
      const ch = matchChannelRef.current;
      matchChannelRef.current = null;
      pendingRemovals.push(supabase.removeChannel(ch));
    }
    cleanupPeerOnly();
    if (pendingRemovals.length > 0) {
      void Promise.all(pendingRemovals).then(() => {
        disconnectRealtimeIfIdle();
      });
    } else {
      disconnectRealtimeIfIdle();
    }
  }, [clearAutoNext, clearHeartbeat, cleanupPeerOnly, disconnectRealtimeIfIdle]);

  const dropRealtimeForLiveCall = useCallback(
    (matchId: number) => {
      if (
        activeMatchRef.current?.id !== matchId ||
        pcRef.current?.connectionState !== 'connected' ||
        dcRef.current?.readyState !== 'open'
      ) {
        return;
      }

      const removals: Promise<unknown>[] = [];
      if (signalChannelRef.current) {
        const ch = signalChannelRef.current;
        signalChannelRef.current = null;
        removals.push(supabase.removeChannel(ch));
      }
      if (matchChannelRef.current) {
        const ch = matchChannelRef.current;
        matchChannelRef.current = null;
        removals.push(supabase.removeChannel(ch));
      }

      if (removals.length > 0) {
        void Promise.all(removals).then(() => {
          if (
            activeMatchRef.current?.id === matchId &&
            pcRef.current?.connectionState === 'connected'
          ) {
            disconnectRealtimeIfIdle();
          }
        });
      }
    },
    [disconnectRealtimeIfIdle]
  );

  const sendPeerHangup = useCallback(() => {
    const dc = dcRef.current;
    if (!dc) return;
    if (dc.readyState === 'open') {
      try {
        dc.send(JSON.stringify({ type: 'hangup' }));
      } catch {
        // Channel closing
      }
      dc.close();
    }
  }, []);

  const handleStrangerEnded = useCallback(
    (matchId: number, statusLabel: string, systemNotice: string) => {
      if (
        isStoppingRef.current ||
        activeMatchRef.current?.id !== matchId ||
        autoNextTriggeredMatchIdRef.current === matchId ||
        phaseRef.current === 'idle'
      ) {
        return;
      }

      autoNextTriggeredMatchIdRef.current = matchId;
      cleanupPeerOnly();
      activeMatchRef.current = null;
      setActiveMatch(null);

      const canAutoContinue =
        hasBothLiveTracks(localStreamRef.current) &&
        (typeof navigator === 'undefined' || navigator.onLine);

      if (!canAutoContinue) {
        setPhase('ended');
        setConnectionInfo(statusLabel);
        appendMessage('system', systemNotice);
        return;
      }

      clearAutoNext();
      setPhase('searching');
      setConnectionInfo('Stranger left · Finding next...');
      appendMessage('system', `${systemNotice} Finding someone new...`);

      // Brief delay lets DB record recent_pairs before next match query runs
      autoNextTimerRef.current = window.setTimeout(() => {
        autoNextTimerRef.current = null;
        if (isStoppingRef.current || phaseRef.current !== 'searching') return;
        const prefs = lastSearchPrefsRef.current;
        void startSearchRef.current?.(prefs.interests, prefs.strictInterests, {
          preserveMessages: true,
        });
      }, 450);
    },
    [appendMessage, cleanupPeerOnly, clearAutoNext]
  );

  const sendSignal = useCallback(
    async (
      matchId: number,
      signalType: SignalType,
      payload: RTCSessionDescriptionInit | RTCIceCandidateInit | { batch: RTCIceCandidateInit[] } | Record<string, unknown>
    ) => {
      const { error } = await supabase.from('webrtc_signals').insert({
        match_id: matchId,
        signal_type: signalType,
        payload,
      });
      if (error && activeMatchRef.current?.id === matchId) {
        console.warn('Signal insert failed:', error.message);
      }
    },
    []
  );

  const flushIceBatch = useCallback(
    (matchId: number) => {
      if (iceBatchTimerRef.current !== null) {
        window.clearTimeout(iceBatchTimerRef.current);
        iceBatchTimerRef.current = null;
      }
      if (activeMatchRef.current?.id !== matchId) {
        iceBatchQueueRef.current = [];
        return;
      }
      const candidates = iceBatchQueueRef.current.splice(0);
      if (candidates.length === 0) return;

      const payload =
        candidates.length === 1 ? candidates[0] : { batch: candidates };
      void sendSignal(matchId, 'ice_candidate', payload);
    },
    [sendSignal]
  );

  const setupDataChannel = useCallback(
    (channel: RTCDataChannel, match: MatchRow) => {
      dcRef.current = channel;

      channel.onopen = () => {
        setPhase('connected');
        setConnectionInfo('Live');
        if (!markedConnectedRef.current) {
          markedConnectedRef.current = true;
          void supabase.rpc('mark_match_connected', { p_match_id: match.id });
        }
        dropRealtimeForLiveCall(match.id);
      };

      channel.onmessage = (event) => {
        try {
          const packet = JSON.parse(String(event.data)) as DataPacket;
          if (packet.type === 'chat' && typeof packet.text === 'string') {
            setStrangerTyping(false);
            appendMessage('stranger', packet.text);
          } else if (packet.type === 'typing') {
            setStrangerTyping(Boolean(packet.isTyping));
            if (typingTimeoutRef.current !== null) {
              window.clearTimeout(typingTimeoutRef.current);
            }
            if (packet.isTyping) {
              typingTimeoutRef.current = window.setTimeout(() => {
                setStrangerTyping(false);
              }, 3000);
            }
          } else if (packet.type === 'hangup') {
            if (
              activeMatchRef.current?.id === match.id &&
              phaseRef.current !== 'idle'
            ) {
              void supabase.rpc('end_match', { p_match_id: match.id });
              handleStrangerEnded(
                match.id,
                'Stranger left',
                'Stranger left the conversation.'
              );
            }
          }
        } catch {
          // Ignore malformed non-JSON payloads
        }
      };

      channel.onclose = () => {
        if (
          activeMatchRef.current?.id === match.id &&
          phaseRef.current === 'connected'
        ) {
          void supabase.rpc('end_match', { p_match_id: match.id });
          handleStrangerEnded(
            match.id,
            'Stranger disconnected',
            'Stranger disconnected.'
          );
        }
      };
    },
    [appendMessage, dropRealtimeForLiveCall, handleStrangerEnded]
  );

  const handleSignalRow = useCallback(
    async (row: WebRtcSignalRow, match: MatchRow, uid: string) => {
      if (row.sender_id === uid) return;
      if (processedSignalsRef.current.has(row.id)) return;
      processedSignalsRef.current.add(row.id);

      const pc = pcRef.current;
      if (!pc) return;

      try {
        if (row.signal_type === 'offer') {
          const offer = row.payload as RTCSessionDescriptionInit;
          if (pc.signalingState !== 'stable') return;
          await pc.setRemoteDescription(new RTCSessionDescription(offer));

          for (const candidate of pendingIceRef.current) {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          }
          pendingIceRef.current = [];

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await sendSignal(match.id, 'answer', {
            type: answer.type,
            sdp: answer.sdp,
          });
        } else if (row.signal_type === 'answer') {
          const answer = row.payload as RTCSessionDescriptionInit;
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(answer));
            for (const candidate of pendingIceRef.current) {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            }
            pendingIceRef.current = [];
          }
        } else if (row.signal_type === 'ice_candidate') {
          const raw = row.payload as
            | RTCIceCandidateInit
            | { batch?: RTCIceCandidateInit[] };
          const candidates =
            raw && 'batch' in raw && Array.isArray(raw.batch)
              ? raw.batch
              : [raw as RTCIceCandidateInit];
          for (const candidate of candidates) {
            if (!candidate) continue;
            if (pc.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } else {
              pendingIceRef.current.push(candidate);
            }
          }
        } else if (row.signal_type === 'hangup') {
          if (activeMatchRef.current?.id === match.id) {
            handleStrangerEnded(
              match.id,
              'Stranger left',
              'Stranger left the conversation.'
            );
          }
        }
      } catch (err) {
        console.warn('Error handling WebRTC signal:', err);
      }
    },
    [handleStrangerEnded, sendSignal]
  );

  const startWebRtcForMatch = useCallback(
    async (match: MatchRow, uid: string) => {
      if (activeMatchRef.current?.id === match.id && pcRef.current) return;

      clearAutoNext();
      clearHeartbeat();
      cleanupPeerOnly();
      autoNextTriggeredMatchIdRef.current = null;
      setActiveMatch(match);
      activeMatchRef.current = match;
      setPhase('connecting');
      setConnectionInfo('Connecting...');
      setMessages([]);

      const peerIsUser1 = match.user1_id !== uid;
      const peerName = peerIsUser1 ? match.user1_name : match.user2_name;
      const peerCountry = peerIsUser1
        ? match.user1_country_name
        : match.user2_country_name;
      const peerGender = peerIsUser1
        ? match.user1_gender
        : match.user2_gender;
      const peerGenderText =
        peerGender === 'male'
          ? 'Male'
          : peerGender === 'female'
            ? 'Female'
            : peerGender === 'non_binary'
              ? 'Non-binary'
              : '';
      const peerMeta = [peerGenderText, peerCountry].filter(Boolean).join(', ');
      const peerLabel = peerName
        ? `${peerName}${peerMeta ? ` (${peerMeta})` : ''}`
        : 'a stranger';

      if (match.matched_interests.length > 0) {
        appendMessage(
          'system',
          `Matched with ${peerLabel} on shared interests: ${match.matched_interests.join(', ')}`
        );
      } else {
        appendMessage('system', `Connected with ${peerLabel}. Say hi!`);
      }

      const [stream, iceServers] = await Promise.all([
        ensureLocalMedia(),
        getIceServers(),
      ]);
      if (!stream || !hasBothLiveTracks(stream)) {
        setPhase('idle');
        setConnectionInfo('Idle');
        setActiveMatch(null);
        activeMatchRef.current = null;
        void supabase.rpc('end_match', { p_match_id: match.id });
        return;
      }

      const pc = new RTCPeerConnection({
        iceServers,
        iceCandidatePoolSize: 2,
      });
      pcRef.current = pc;

      const inboundStream = new MediaStream();
      setRemoteStream(inboundStream);

      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      pc.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((track) => {
          inboundStream.addTrack(track);
        });
        if (!event.streams[0] && event.track) {
          inboundStream.addTrack(event.track);
        }
        setRemoteStream(new MediaStream(inboundStream.getTracks()));
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          iceBatchQueueRef.current.push(event.candidate.toJSON());
          if (iceBatchQueueRef.current.length >= 12) {
            flushIceBatch(match.id);
          } else if (iceBatchTimerRef.current === null) {
            iceBatchTimerRef.current = window.setTimeout(() => {
              flushIceBatch(match.id);
            }, 150);
          }
        } else {
          flushIceBatch(match.id);
        }
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        if (state === 'connected') {
          if (disconnectGraceTimerRef.current !== null) {
            window.clearTimeout(disconnectGraceTimerRef.current);
            disconnectGraceTimerRef.current = null;
          }
          if (signalPollTimerRef.current !== null) {
            window.clearInterval(signalPollTimerRef.current);
            signalPollTimerRef.current = null;
          }
          setPhase('connected');
          setConnectionInfo('Live');
          if (!markedConnectedRef.current) {
            markedConnectedRef.current = true;
            void supabase.rpc('mark_match_connected', { p_match_id: match.id });
          }
          // Handshake complete; drop DB signal channel and free Realtime socket once DataChannel is open
          if (signalChannelRef.current) {
            const ch = signalChannelRef.current;
            signalChannelRef.current = null;
            void supabase.removeChannel(ch);
          }
          dropRealtimeForLiveCall(match.id);
        } else if (state === 'disconnected') {
          // Brief ICE disconnects often self-recover; only end after 6s grace period
          if (disconnectGraceTimerRef.current === null) {
            disconnectGraceTimerRef.current = window.setTimeout(() => {
              disconnectGraceTimerRef.current = null;
              if (
                pcRef.current === pc &&
                pc.connectionState === 'disconnected' &&
                activeMatchRef.current?.id === match.id &&
                phaseRef.current !== 'ended' &&
                phaseRef.current !== 'idle'
              ) {
                void supabase.rpc('end_match', { p_match_id: match.id });
                handleStrangerEnded(
                  match.id,
                  'Connection lost',
                  'Connection lost with stranger.'
                );
              }
            }, 6000);
          }
        } else if (state === 'failed' || state === 'closed') {
          if (
            activeMatchRef.current?.id === match.id &&
            phaseRef.current !== 'ended' &&
            phaseRef.current !== 'idle'
          ) {
            void supabase.rpc('end_match', { p_match_id: match.id });
            handleStrangerEnded(
              match.id,
              'Connection lost',
              'Connection lost with stranger.'
            );
          }
        }
      };

      const isCaller = match.caller_id === uid;
      if (isCaller) {
        const channel = pc.createDataChannel('gogu-chat', { ordered: true });
        setupDataChannel(channel, match);
      } else {
        pc.ondatachannel = (event) => {
          setupDataChannel(event.channel, match);
        };
      }

      const fetchAndProcessSignals = async () => {
        if (pcRef.current !== pc || activeMatchRef.current?.id !== match.id) return;
        const { data: existing } = await supabase
          .from('webrtc_signals')
          .select('*')
          .eq('match_id', match.id)
          .order('id', { ascending: true });

        if (existing) {
          for (const row of existing as WebRtcSignalRow[]) {
            await handleSignalRow(row, match, uid);
          }
        }
      };

      let handshakeStarted = false;
      const beginHandshake = async () => {
        if (handshakeStarted) return;
        handshakeStarted = true;
        await fetchAndProcessSignals();
        if (
          isCaller &&
          pcRef.current === pc &&
          pc.signalingState === 'stable' &&
          !pc.localDescription
        ) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await sendSignal(match.id, 'offer', {
            type: offer.type,
            sdp: offer.sdp,
          });
        }
      };

      if (realtimeDegradedRef.current) {
        // Pure HTTP REST fallback when Realtime socket quota is full
        void beginHandshake();
      } else {
        // Subscribe to signaling inserts, with 1.2s fallback kickoff so slow Realtime never stalls handshake
        const fallbackKickoff = window.setTimeout(() => {
          void beginHandshake();
        }, 1200);

        const sigChannel = supabase
          .channel(`signals:${match.id}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'webrtc_signals',
              filter: `match_id=eq.${match.id}`,
            },
            (payload) => {
              void handleSignalRow(
                payload.new as WebRtcSignalRow,
                match,
                uid
              );
            }
          )
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              window.clearTimeout(fallbackKickoff);
              void beginHandshake();
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
              realtimeDegradedRef.current = true;
              window.clearTimeout(fallbackKickoff);
              if (signalChannelRef.current === sigChannel) {
                signalChannelRef.current = null;
              }
              void supabase.removeChannel(sigChannel).then(() => {
                disconnectRealtimeIfIdle();
              });
              void beginHandshake();
            }
          });

        signalChannelRef.current = sigChannel;
      }

      // Poll signals over HTTP REST while connecting so handshake succeeds even without Realtime sockets
      const signalPollMs = realtimeDegradedRef.current ? 650 : 1200;
      signalPollTimerRef.current = window.setInterval(() => {
        if (
          phaseRef.current !== 'connecting' ||
          activeMatchRef.current?.id !== match.id
        ) {
          if (signalPollTimerRef.current !== null) {
            window.clearInterval(signalPollTimerRef.current);
            signalPollTimerRef.current = null;
          }
          return;
        }
        void fetchAndProcessSignals();
      }, signalPollMs);
    },
    [
      appendMessage,
      cleanupPeerOnly,
      clearAutoNext,
      clearHeartbeat,
      disconnectRealtimeIfIdle,
      dropRealtimeForLiveCall,
      ensureLocalMedia,
      flushIceBatch,
      handleSignalRow,
      handleStrangerEnded,
      sendSignal,
      setupDataChannel,
    ]
  );

  const subscribeToMatchEvents = useCallback(
    (uid: string): Promise<void> => {
      if (matchChannelRef.current) {
        void supabase.removeChannel(matchChannelRef.current);
      }

      const handleMatchPayload = (
        eventType: string,
        newRow: Partial<MatchRow> | null,
        oldRow: Partial<MatchRow> | null
      ) => {
        if (eventType === 'DELETE') {
          const deletedId = oldRow?.id;
          if (
            deletedId &&
            activeMatchRef.current?.id === deletedId &&
            phaseRef.current !== 'ended' &&
            phaseRef.current !== 'idle'
          ) {
            handleStrangerEnded(
              deletedId,
              'Stranger skipped',
              'Stranger disconnected.'
            );
          }
          return;
        }

        const row = newRow as MatchRow | null;
        if (!row || (row.user1_id !== uid && row.user2_id !== uid)) return;

        if (row.status === 'ended') {
          // Peer has received the ended notification; remove the ended room row immediately
          void supabase.rpc('ack_ended_match', { p_match_id: row.id });
          if (
            activeMatchRef.current?.id === row.id &&
            phaseRef.current !== 'ended'
          ) {
            handleStrangerEnded(
              row.id,
              'Stranger skipped',
              'Stranger disconnected.'
            );
          }
          return;
        }

        if (!activeMatchRef.current || activeMatchRef.current.id !== row.id) {
          void startWebRtcForMatch(row, uid);
        }
      };

      return new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve();
        };

        const timeout = window.setTimeout(finish, 1500);

        const ch = supabase
          .channel(`matches:${uid}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'matches',
              filter: `user1_id=eq.${uid}`,
            },
            (payload) =>
              handleMatchPayload(
                payload.eventType,
                payload.new as Partial<MatchRow> | null,
                payload.old as Partial<MatchRow> | null
              )
          )
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'matches',
              filter: `user2_id=eq.${uid}`,
            },
            (payload) =>
              handleMatchPayload(
                payload.eventType,
                payload.new as Partial<MatchRow> | null,
                payload.old as Partial<MatchRow> | null
              )
          )
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              realtimeDegradedRef.current = false;
              window.clearTimeout(timeout);
              finish();
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
              realtimeDegradedRef.current = true;
              if (matchChannelRef.current === ch) {
                matchChannelRef.current = null;
              }
              void supabase.removeChannel(ch).then(() => {
                disconnectRealtimeIfIdle();
              });
              window.clearTimeout(timeout);
              finish();
            }
          });

        matchChannelRef.current = ch;
      });
    },
    [disconnectRealtimeIfIdle, handleStrangerEnded, startWebRtcForMatch]
  );

  const startSearch = useCallback(
    async (
      interests: string[],
      strictInterests: boolean,
      options?: { preserveMessages?: boolean }
    ) => {
      isStoppingRef.current = false;
      lastSearchPrefsRef.current = { interests, strictInterests };
      clearAutoNext();
      setMatchError(null);
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setMatchError('You are offline — check your internet connection.');
        return;
      }

      const stream = await ensureLocalMedia();
      if (!stream || !hasBothLiveTracks(stream)) {
        setMatchError('Enable both camera and microphone before matching.');
        return;
      }

      const uid = userIdRef.current ?? (await ensureAuth());
      if (!uid) return;

      // Pre-warm ephemeral relay credentials while searching so calls start fast
      void getIceServers();

      // Notify any current peer instantaneously via DataChannel before tearing down
      sendPeerHangup();
      activeMatchRef.current = null;
      autoNextTriggeredMatchIdRef.current = null;
      cleanupChannels();
      setActiveMatch(null);
      if (!options?.preserveMessages) {
        setMessages([]);
      }
      setPhase('searching');
      setConnectionInfo(
        options?.preserveMessages ? 'Stranger left · Finding next...' : 'Searching...'
      );

      await subscribeToMatchEvents(uid);

      const { data, error } = await supabase.rpc('find_match', {
        p_interests: interests,
        p_strict_interests: strictInterests,
      });

      if (error) {
        setMatchError(formatConnectionError(error));
        setPhase('idle');
        setConnectionInfo('Idle');
        cleanupChannels();
        return;
      }

      const rows = (data ?? []) as MatchRow[];
      if (rows.length > 0) {
        await startWebRtcForMatch(rows[0], uid);
        return;
      }

      // Fast REST recovery poll (1.2s when Realtime degraded, 2.5s normally)
      let checkingMatch = false;
      const matchPollMs = realtimeDegradedRef.current ? 1200 : 2500;
      matchPollTimerRef.current = window.setInterval(() => {
        if (phaseRef.current !== 'searching' || checkingMatch) return;
        if (!navigator.onLine) return;
        checkingMatch = true;

        void (async () => {
          try {
            const { data: activeRow } = await supabase
              .from('matches')
              .select('*')
              .neq('status', 'ended')
              .order('id', { ascending: false })
              .limit(1)
              .maybeSingle();

            if (activeRow && phaseRef.current === 'searching') {
              await startWebRtcForMatch(activeRow as MatchRow, uid);
            }
          } finally {
            checkingMatch = false;
          }
        })();
      }, matchPollMs);

      let heartbeatTicks = 0;
      heartbeatTimerRef.current = window.setInterval(() => {
        if (phaseRef.current !== 'searching') return;
        if (!navigator.onLine) {
          setConnectionInfo('Offline — waiting...');
          return;
        }
        heartbeatTicks += 1;
        void supabase
          .rpc('heartbeat_queue')
          .then(async ({ data: stillQueued, error: hbErr }) => {
            if (phaseRef.current !== 'searching') return;
            if (hbErr) {
              setConnectionInfo('Slow network — retrying...');
              return;
            }
            if (stillQueued === false || heartbeatTicks % 2 === 0) {
              // Recover missed Realtime INSERTs and re-check peers whose repeat cooldown expired
              const { data: activeRow } = await supabase
                .from('matches')
                .select('*')
                .neq('status', 'ended')
                .order('id', { ascending: false })
                .limit(1)
                .maybeSingle();

              if (activeRow && phaseRef.current === 'searching') {
                await startWebRtcForMatch(activeRow as MatchRow, uid);
                return;
              }

              const { data: retryRows } = await supabase.rpc('find_match', {
                p_interests: interests,
                p_strict_interests: strictInterests,
              });
              const matched = (retryRows ?? []) as MatchRow[];
              if (matched.length > 0 && phaseRef.current === 'searching') {
                await startWebRtcForMatch(matched[0], uid);
              }
              return;
            }
            setConnectionInfo('Searching...');
          });
      }, 10000);
    },
    [
      cleanupChannels,
      clearAutoNext,
      ensureAuth,
      ensureLocalMedia,
      sendPeerHangup,
      startWebRtcForMatch,
      subscribeToMatchEvents,
    ]
  );

  startSearchRef.current = startSearch;

  const stopAll = useCallback(async () => {
    isStoppingRef.current = true;
    clearAutoNext();
    const currentMatch = activeMatchRef.current;
    sendPeerHangup();
    cleanupChannels();
    setPhase('idle');
    setConnectionInfo('Idle');
    setActiveMatch(null);
    activeMatchRef.current = null;

    if (currentMatch && currentMatch.status !== 'ended') {
      await supabase.rpc('end_match', { p_match_id: currentMatch.id });
    } else {
      await supabase.rpc('leave_queue');
    }
  }, [cleanupChannels, clearAutoNext, sendPeerHangup]);

  const sendChatMessage = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text || dcRef.current?.readyState !== 'open') return false;
      dcRef.current.send(JSON.stringify({ type: 'chat', text }));
      dcRef.current.send(JSON.stringify({ type: 'typing', isTyping: false }));
      appendMessage('me', text);
      return true;
    },
    [appendMessage]
  );

  const sendTypingIndicator = useCallback((isTyping: boolean) => {
    if (dcRef.current?.readyState !== 'open') return;
    dcRef.current.send(JSON.stringify({ type: 'typing', isTyping }));
  }, []);

  useEffect(() => {
    const handleLeave = () => {
      sendPeerHangup();
      const current = activeMatchRef.current;
      if (current) {
        void supabase.rpc('end_match', { p_match_id: current.id });
      } else if (phaseRef.current === 'searching') {
        void supabase.rpc('leave_queue');
      }
    };

    window.addEventListener('pagehide', handleLeave);
    return () => {
      window.removeEventListener('pagehide', handleLeave);
      handleLeave();
      cleanupChannels();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cleanupChannels, sendPeerHangup]);

  const strangerProfile = useMemo(() => {
    if (!activeMatch || !userId) return null;
    const peerIsUser1 = activeMatch.user1_id !== userId;
    const name = peerIsUser1 ? activeMatch.user1_name : activeMatch.user2_name;
    const countryCode = peerIsUser1
      ? activeMatch.user1_country_code
      : activeMatch.user2_country_code;
    const countryName = peerIsUser1
      ? activeMatch.user1_country_name
      : activeMatch.user2_country_name;
    const gender = peerIsUser1
      ? activeMatch.user1_gender
      : activeMatch.user2_gender;
    if (!name && !countryCode) return null;
    return {
      name: name ?? 'Stranger',
      countryCode: countryCode ?? '',
      countryName: countryName ?? '',
      gender: gender ?? 'prefer_not_to_say',
    };
  }, [activeMatch, userId]);

  const getPeerConnection = useCallback(() => pcRef.current, []);

  return {
    userId,
    authReady,
    authError,
    anonymousAuthDisabled,
    retryAuth: ensureAuth,
    profile,
    profileLoading,
    profileLoadFailed,
    saveProfile,
    strangerProfile,
    getPeerConnection,
    phase,
    activeMatch,
    localStream,
    remoteStream,
    mediaReady,
    requestMedia: ensureLocalMedia,
    mediaError,
    connectionInfo,
    messages,
    strangerTyping,
    matchError,
    startSearch,
    stopAll,
    sendChatMessage,
    sendTypingIndicator,
  };
}
