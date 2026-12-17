import { useEffect, useRef } from 'react';
import {
  AudioLines,
  CameraOff,
  Radar,
  RefreshCw,
  UsersRound,
} from 'lucide-react';
import { CountryFlag } from './CountryFlag';
import { StrangerIdleShowcase } from './StrangerIdleShowcase';
import type { SessionPhase } from '../types/matchmaking';

interface VideoTileProps {
  stream: MediaStream | null;
  muted?: boolean;
  mirrored?: boolean;
  label: string;
  countryCode?: string | null;
  phase?: SessionPhase;
  connectionInfo?: string;
  isHero?: boolean;
  mediaReady?: boolean;
  onRequestMedia?: () => void;
  matchedInterests?: string[];
  className?: string;
}

export function VideoTile({
  stream,
  muted = false,
  mirrored = false,
  label,
  countryCode,
  phase,
  connectionInfo,
  isHero = false,
  mediaReady = true,
  onRequestMedia,
  matchedInterests = [],
  className = '',
}: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
  }, [stream]);

  const hasLiveVideoTrack = Boolean(
    stream?.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)
  );

  const showSelfReadyOverlay = !isHero && (!hasLiveVideoTrack || !mediaReady);

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border transition-colors duration-300 ${
        isHero
          ? 'border-slate-900/10 bg-white/60 shadow-2xl shadow-cyan-950/10 dark:border-white/10 dark:bg-slate-950/75 dark:shadow-black/50'
          : 'border-slate-900/15 bg-white/85 shadow-xl shadow-slate-900/15 dark:border-white/15 dark:bg-slate-900/90 dark:shadow-black/60'
      } ${className}`}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          mirrored ? '-scale-x-100' : ''
        } ${hasLiveVideoTrack && !showSelfReadyOverlay ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Fallback / State Overlay */}
      {(!hasLiveVideoTrack || showSelfReadyOverlay) && (
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center text-center ${
            isHero && (!phase || phase === 'idle') ? '' : 'p-6'
          }`}
        >
          {!(isHero && (!phase || phase === 'idle')) && (
            <div
              className={`pointer-events-none absolute inset-0 opacity-75 ${
                phase === 'searching' || phase === 'connecting'
                  ? 'bg-[radial-gradient(circle_at_50%_45%,rgba(6,182,212,0.22),rgba(249,115,22,0.12)_45%,transparent_75%)]'
                  : 'bg-[radial-gradient(circle_at_50%_45%,rgba(16,185,129,0.14),rgba(56,189,248,0.10)_50%,transparent_75%)]'
              }`}
            />
          )}

          {isHero ? (
            !phase || phase === 'idle' ? (
              <StrangerIdleShowcase />
            ) : (
              <div className="relative z-10 flex max-w-sm flex-col items-center">
                <div className="relative mb-5 flex h-20 w-20 items-center justify-center">
                  {(phase === 'searching' || phase === 'connecting') && (
                    <span className="radar-ring bg-prism-gradient absolute inset-0 rounded-full opacity-50" />
                  )}
                  <div className="bg-prism-gradient relative flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-lg shadow-cyan-500/25">
                    {phase === 'searching' ? (
                      <Radar className="h-8 w-8 animate-spin" />
                    ) : phase === 'connecting' ? (
                      <AudioLines className="h-8 w-8 animate-pulse" />
                    ) : (
                      <UsersRound className="h-8 w-8" />
                    )}
                  </div>
                </div>

                <h3 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {phase === 'searching' && 'Finding someone live...'}
                  {phase === 'connecting' && 'Connecting you now...'}
                  {phase === 'connected' && 'Waiting for stranger video...'}
                  {phase === 'ended' && 'Chat ended'}
                </h3>

                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {phase === 'searching' &&
                    (connectionInfo?.includes('Finding next')
                      ? 'Previous chat ended — finding someone new right now.'
                      : 'Looking for an available person right now.')}
                  {phase === 'connecting' &&
                    'Setting up your private live call...'}
                  {phase === 'connected' &&
                    'Live connection active — video stream loading.'}
                  {phase === 'ended' &&
                    'Check your camera, microphone, and internet, then hit Next Stranger.'}
                </p>
              </div>
            )
          ) : (
            <div className="relative z-10 flex max-w-xs flex-col items-center gap-2.5 text-slate-600 dark:text-slate-300">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-900/10 bg-slate-900/5 dark:border-white/10 dark:bg-white/5">
                <CameraOff className="h-7 w-7 text-rose-500" />
              </div>
              <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                Camera &amp; Mic Required
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Both camera and microphone must be active before you can match.
              </span>
              {onRequestMedia && (
                <button
                  type="button"
                  onClick={onRequestMedia}
                  className="bg-prism-gradient bg-prism-gradient-hover mt-1 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-md shadow-cyan-500/20 transition active:scale-95"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Enable Camera &amp; Mic
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Top Labels */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              phase === 'connected'
                ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                : phase === 'searching' || phase === 'connecting'
                  ? 'animate-ping bg-amber-400'
                  : 'bg-slate-400'
            }`}
          />
          {countryCode && <CountryFlag code={countryCode} className="h-3.5 w-5" />}
          {label}
        </span>

        {isHero && matchedInterests.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {matchedInterests.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-cyan-300/30 bg-cyan-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
