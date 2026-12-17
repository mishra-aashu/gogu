import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  MessageCircle,
  Moon,
  PencilLine,
  Play,
  RefreshCw,
  SkipForward,
  Square,
  Sun,
  Tags,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
import { ChatPanel } from './components/ChatPanel';
import { CountryFlag } from './components/CountryFlag';
import { InterestBar } from './components/InterestBar';
import { NetworkTracerPill } from './components/NetworkTracerPill';
import { OnboardingModal } from './components/OnboardingModal';
import { VideoTile } from './components/VideoTile';
import { getSupabaseAuthSettingsUrl } from './lib/supabase';
import { useNetworkTracer } from './hooks/useNetworkTracer';
import { useOmegleMatch } from './hooks/useOmegleMatch';
import { useTheme } from './hooks/useTheme';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [interests, setInterests] = useState<string[]>([]);
  const [strictInterests, setStrictInterests] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showInterests, setShowInterests] = useState(false);
  const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const {
    authReady,
    authError,
    anonymousAuthDisabled,
    retryAuth,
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
    requestMedia,
    mediaError,
    connectionInfo,
    messages,
    strangerTyping,
    matchError,
    startSearch,
    stopAll,
    sendChatMessage,
    sendTypingIndicator,
  } = useOmegleMatch();

  const {
    metrics: networkMetrics,
    dataSaver,
    setDataSaver,
  } = useNetworkTracer({
    phase,
    getPeerConnection,
  });

  const lastSeenMsgCountRef = useRef(0);
  const isBusy =
    phase === 'searching' || phase === 'connecting' || phase === 'connected';

  // Track unread stranger messages while chat drawer is closed
  useEffect(() => {
    if (isChatOpen) {
      lastSeenMsgCountRef.current = messages.length;
      setUnreadCount(0);
      return;
    }

    if (messages.length < lastSeenMsgCountRef.current) {
      lastSeenMsgCountRef.current = messages.length;
      setUnreadCount(0);
      return;
    }

    const newStrangerMsgs = messages
      .slice(lastSeenMsgCountRef.current)
      .filter((m) => m.sender === 'stranger').length;

    if (newStrangerMsgs > 0) {
      setUnreadCount((prev) => prev + newStrangerMsgs);
    }
    lastSeenMsgCountRef.current = messages.length;
  }, [isChatOpen, messages]);

  // Reset unread count on new match/idle
  useEffect(() => {
    if (phase === 'idle' || phase === 'searching') {
      setUnreadCount(0);
      lastSeenMsgCountRef.current = 0;
    }
  }, [phase]);

  const needsOnboarding =
    authReady &&
    !anonymousAuthDisabled &&
    !profileLoading &&
    !profileLoadFailed &&
    !authError &&
    !profile;
  const showProfileModal = needsOnboarding || isProfileEditorOpen;

  // Omegle-fast Esc shortcut: instant Next Stranger or cancel search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || showProfileModal) return;
      if (phase === 'searching') {
        e.preventDefault();
        void stopAll();
      } else if (
        mediaReady &&
        (phase === 'connecting' || phase === 'connected' || phase === 'ended')
      ) {
        e.preventDefault();
        void startSearch(interests, strictInterests);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [interests, mediaReady, phase, showProfileModal, startSearch, stopAll, strictInterests]);

  const handlePrimaryAction = () => {
    if (!authReady || anonymousAuthDisabled || !mediaReady) return;
    if (!profile) {
      setIsProfileEditorOpen(true);
      return;
    }
    setShowInterests(false);
    void startSearch(interests, strictInterests);
  };

  const toggleChat = () => {
    setIsChatOpen((open) => {
      const next = !open;
      if (next) {
        setUnreadCount(0);
        setShowInterests(false);
      }
      return next;
    });
  };

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#f5f6fb] text-slate-900 transition-colors duration-300 dark:bg-[#070910] dark:text-slate-100">
      {/* Ambient Aurora Mesh Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="aurora-orb-a absolute -top-36 -left-28 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(255,94,98,0.22),rgba(255,153,102,0.14)_45%,transparent_72%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(255,94,98,0.18),rgba(245,158,11,0.10)_45%,transparent_72%)]" />
        <div className="aurora-orb-b absolute -right-24 -bottom-32 h-[540px] w-[540px] rounded-full bg-[radial-gradient(circle,rgba(0,210,255,0.22),rgba(16,185,129,0.15)_45%,transparent_72%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(6,182,212,0.20),rgba(16,185,129,0.14)_45%,transparent_72%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.03)_1px,transparent_1px)] bg-[size:40px_40px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.025)_1px,transparent_1px)]" />
      </div>

      {/* Compact Top Navigation */}
      <header className="relative z-40 flex w-full shrink-0 items-center justify-between gap-2 px-3 py-2 sm:px-5 lg:px-7">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div className="bg-prism-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-lg shadow-cyan-500/20 sm:h-9 sm:w-9">
            <BrandMark className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-display text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                gogu
              </span>
              <span className="text-prism-gradient font-mono-tech hidden text-[10px] font-semibold uppercase tracking-widest min-[400px]:inline">
                Live
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
              Meet someone new · Instant video &amp; private chat
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {profile && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setIsProfileEditorOpen(true)}
              title="Edit your name, gender, and country"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/85 px-2.5 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur-xl transition hover:bg-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:h-11 sm:gap-2 sm:rounded-2xl sm:px-4 sm:text-sm dark:border-white/12 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <CountryFlag code={profile.country_code} />
              <span className="max-w-[70px] truncate sm:max-w-[120px]">
                {profile.display_name}
              </span>
              <PencilLine className="hidden h-4 w-4 text-slate-400 sm:block" />
            </button>
          )}

          <NetworkTracerPill
            metrics={networkMetrics}
            connectionInfo={connectionInfo}
            dataSaver={dataSaver}
            onToggleDataSaver={() => setDataSaver((prev) => !prev)}
          />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-white/85 text-slate-700 shadow-sm backdrop-blur-xl transition hover:bg-white active:scale-95 sm:h-11 sm:w-11 sm:rounded-2xl dark:border-white/12 dark:bg-slate-900/80 dark:text-amber-300 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? (
              <Sun className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
            ) : (
              <Moon className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
            )}
          </button>
        </div>
      </header>

      {/* Setup / Network / Error Notices */}
      {(anonymousAuthDisabled ||
        !networkMetrics.isOnline ||
        (networkMetrics.isSlow && isBusy && !dataSaver) ||
        matchError ||
        (authError && !anonymousAuthDisabled) ||
        mediaError) && (
        <div className="relative z-10 w-full shrink-0 space-y-1.5 px-3 pb-2 sm:px-5 lg:px-7">
          {!networkMetrics.isOnline && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/12 px-4 py-2 text-xs font-semibold text-rose-800 backdrop-blur-md dark:text-rose-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>
                  You are offline. Reconnecting automatically once internet returns.
                </span>
              </div>
            </div>
          )}

          {networkMetrics.isOnline && networkMetrics.isSlow && isBusy && !dataSaver && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-900 backdrop-blur-md dark:text-amber-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  Slow connection detected
                  {networkMetrics.rttMs !== null ? ` (${networkMetrics.rttMs} ms)` : ''}
                  — video quality lowered automatically to keep audio and chat smooth.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDataSaver(true)}
                className="rounded-lg bg-amber-500 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-amber-600"
              >
                Lock Data Saver
              </button>
            </div>
          )}
          {anonymousAuthDisabled && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs text-amber-950 backdrop-blur-md dark:text-amber-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  Guest sign-in is disabled in project auth settings.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={getSupabaseAuthSettingsUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1 font-semibold text-white transition hover:bg-amber-600"
                >
                  Auth Settings <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => void retryAuth()}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-2.5 py-1 font-semibold transition hover:bg-amber-500/20"
                >
                  <RefreshCw className="h-3 w-3" /> Retry
                </button>
              </div>
            </div>
          )}

          {(matchError || (authError && !anonymousAuthDisabled) || mediaError) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-1.5 text-xs font-medium text-rose-800 backdrop-blur-md dark:text-rose-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                <span>{matchError || authError || mediaError}</span>
              </div>
              <div className="flex items-center gap-2">
                {!mediaReady && (
                  <button
                    type="button"
                    onClick={() => void requestMedia()}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-rose-600"
                  >
                    <RefreshCw className="h-3 w-3" /> Retry Camera &amp; Mic
                  </button>
                )}
                {(authError || profileLoadFailed) && !anonymousAuthDisabled && (
                  <button
                    type="button"
                    onClick={() => void retryAuth()}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-rose-600"
                  >
                    <RefreshCw className="h-3 w-3" /> Retry Connection
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content: Full-Width Side-by-Side Videos + Optional Toggleable Chat */}
      <main
        className={`relative z-10 flex min-h-0 w-full flex-1 gap-2.5 overflow-hidden px-3 pb-2 sm:gap-3 sm:px-5 lg:items-center lg:px-7 ${
          isChatOpen ? 'flex-col lg:flex-row' : 'items-center'
        }`}
      >
        {/* Side-by-Side Equal Video Stage (On mobile with Chat open: Stranger stays compact on top) */}
        <section
          className={
            isChatOpen
              ? 'shrink-0 lg:grid lg:h-full lg:min-h-0 lg:flex-1 lg:grid-cols-2 lg:grid-rows-1 lg:place-items-center lg:gap-3'
              : 'grid h-full min-h-0 flex-1 grid-cols-1 grid-rows-2 place-items-center gap-2.5 sm:gap-3 md:grid-cols-2 md:grid-rows-1'
          }
        >
          <VideoTile
            stream={remoteStream}
            countryCode={strangerProfile?.countryCode}
            label={
              strangerProfile
                ? [
                    strangerProfile.name,
                    strangerProfile.gender === 'male'
                      ? 'Male'
                      : strangerProfile.gender === 'female'
                        ? 'Female'
                        : strangerProfile.gender === 'non_binary'
                          ? 'Non-binary'
                          : '',
                    strangerProfile.countryName,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : phase === 'connected'
                  ? 'Stranger · Live'
                  : phase === 'connecting'
                    ? 'Connecting...'
                    : phase === 'searching'
                      ? 'Matching...'
                      : 'Stranger'
            }
            phase={phase}
            connectionInfo={connectionInfo}
            isHero
            matchedInterests={activeMatch?.matched_interests ?? []}
            className={
              isChatOpen
                ? 'h-[34dvh] min-h-[170px] max-h-[240px] w-full lg:aspect-[4/3] lg:h-auto lg:max-h-full'
                : 'h-full min-h-0 w-full'
            }
          />

          <VideoTile
            stream={localStream}
            muted
            mirrored
            countryCode={profile?.country_code}
            label={profile ? `${profile.display_name} (You)` : 'You'}
            mediaReady={mediaReady}
            onRequestMedia={() => void requestMedia()}
            className={
              isChatOpen
                ? 'hidden lg:flex lg:aspect-[4/3] lg:h-auto lg:max-h-full lg:w-full'
                : 'h-full min-h-0 w-full'
            }
          />
        </section>

        {/* Toggleable Live Chat Drawer (Closed by default; opens below Stranger on mobile, right side on desktop) */}
        {isChatOpen && (
          <div className="min-h-0 w-full flex-1 lg:h-full lg:w-[340px] lg:flex-none xl:w-[380px]">
            <ChatPanel
              phase={phase}
              messages={messages}
              strangerTyping={strangerTyping}
              onSendMessage={sendChatMessage}
              onTyping={sendTypingIndicator}
              onClose={() => setIsChatOpen(false)}
            />
          </div>
        )}
      </main>

      {/* Expandable Interests Popover (above dock when toggled) */}
      {showInterests && (
        <div className="relative z-20 mx-auto w-full max-w-4xl shrink-0 px-3 pb-2 sm:px-6">
          <InterestBar
            interests={interests}
            onChange={setInterests}
            strictInterests={strictInterests}
            onToggleStrict={() => setStrictInterests((s) => !s)}
            disabled={phase === 'searching'}
          />
        </div>
      )}

      {/* Bottom Control Dock (Hidden on mobile while Chat is open so Chat fills cleanly) */}
      <footer
        className={`relative z-20 w-full shrink-0 justify-center px-2.5 pb-2.5 sm:px-5 sm:pb-3 lg:px-7 ${
          isChatOpen ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="flex w-full max-w-full items-center justify-between gap-2 rounded-2xl border border-slate-900/12 bg-white/85 px-2 py-2 shadow-xl shadow-slate-900/8 backdrop-blur-2xl sm:w-auto sm:justify-center sm:gap-3 sm:rounded-3xl sm:px-5 sm:py-3 dark:border-white/12 dark:bg-slate-900/80 dark:shadow-black/50">
          {/* Left Zone: Preferences & Chat */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setShowInterests((v) => !v)}
              className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition active:scale-95 sm:h-12 sm:gap-2 sm:rounded-2xl sm:px-5 sm:text-sm ${
                showInterests || interests.length > 0
                  ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-700 dark:text-cyan-200'
                  : 'border-slate-900/10 bg-slate-100/90 text-slate-800 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Tags className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              <span
                className={
                  isBusy ? 'hidden sm:inline' : 'hidden min-[350px]:inline'
                }
              >
                Interests
              </span>
              {interests.length > 0 && (
                <span className="rounded-full bg-cyan-500 px-1.5 py-0.5 text-[10px] font-bold text-white sm:px-2 sm:text-[11px]">
                  {interests.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleChat}
              className={`relative inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition active:scale-95 sm:h-12 sm:gap-2 sm:rounded-2xl sm:px-5 sm:text-sm ${
                isChatOpen
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                  : 'border-slate-900/10 bg-slate-100/90 text-slate-800 hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <MessageCircle className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              <span className="sm:hidden">{isChatOpen ? 'Hide' : 'Chat'}</span>
              <span className="hidden sm:inline">
                {isChatOpen ? 'Hide Chat' : 'Chat'}
              </span>
              {!isChatOpen && unreadCount > 0 && (
                <span className="bg-prism-gradient inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white sm:h-5 sm:min-w-5 sm:px-1.5 sm:text-[11px]">
                  {unreadCount}
                </span>
              )}
              {!isChatOpen && strangerTyping && (
                <span className="h-2 w-2 animate-ping rounded-full bg-cyan-400 sm:h-2.5 sm:w-2.5" />
              )}
            </button>
          </div>

          {/* Visual Separator keeping Chat away from Stop/Match controls */}
          <div
            aria-hidden="true"
            className="h-6 w-px shrink-0 bg-slate-900/12 sm:h-7 dark:bg-white/12"
          />

          {/* Right Zone: Primary Match / Next Action, then Stop on far right */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {phase === 'searching' ? (
              <button
                type="button"
                onClick={() => void stopAll()}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-500/35 bg-rose-500/12 px-3.5 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 active:scale-95 sm:h-12 sm:gap-2 sm:rounded-2xl sm:px-6 sm:text-sm dark:text-rose-300"
              >
                <RefreshCw className="h-4 w-4 animate-spin sm:h-[18px] sm:w-[18px]" />
                <span className="sm:hidden">Cancel</span>
                <span className="hidden sm:inline">Cancel Search</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={
                    !authReady ||
                    anonymousAuthDisabled ||
                    profileLoadFailed ||
                    Boolean(authError) ||
                    !networkMetrics.isOnline ||
                    !mediaReady
                  }
                  onClick={handlePrimaryAction}
                  className="bg-prism-gradient bg-prism-gradient-hover inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/25 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:gap-2.5 sm:rounded-2xl sm:px-8 sm:text-base"
                >
                  {phase === 'idle' && (
                    <>
                      <Play className="h-4 w-4 fill-current sm:h-[18px] sm:w-[18px]" />
                      <span className="min-[420px]:hidden">Start</span>
                      <span className="hidden min-[420px]:inline">
                        Start Matching
                      </span>
                    </>
                  )}
                  {(phase === 'connecting' ||
                    phase === 'connected' ||
                    phase === 'ended') && (
                    <>
                      <SkipForward className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                      <span className="sm:hidden">Next</span>
                      <span className="hidden sm:inline">Next Stranger</span>
                      <kbd className="font-mono-tech ml-1 hidden rounded-md bg-black/25 px-2 py-0.5 text-[11px] font-semibold sm:inline-block">
                        Esc
                      </kbd>
                    </>
                  )}
                </button>

                {isBusy && (
                  <button
                    type="button"
                    onClick={() => void stopAll()}
                    aria-label="Stop call"
                    title="Stop call"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 active:scale-95 sm:h-12 sm:gap-2 sm:rounded-2xl sm:px-4 sm:text-sm dark:text-rose-300"
                  >
                    <Square className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
                    <span className="hidden sm:inline">Stop</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </footer>

      {/* First-Time Name & Country Onboarding / Profile Editor */}
      <OnboardingModal
        open={showProfileModal}
        existingProfile={profile}
        canDismiss={Boolean(profile)}
        onClose={() => setIsProfileEditorOpen(false)}
        onSave={saveProfile}
      />
    </div>
  );
}
