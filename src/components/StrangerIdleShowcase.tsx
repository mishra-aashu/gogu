import { useCallback, useEffect, useRef, useState } from 'react';

interface IconProps {
  className?: string;
}

const CustomIconReady = ({ className }: IconProps) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <path
      d="M12 32H52M32 12V52"
      stroke="currentColor"
      strokeOpacity="0.2"
      strokeWidth="1"
      strokeDasharray="3 3"
    />
    <circle
      cx="32"
      cy="32"
      r="22"
      stroke="currentColor"
      strokeOpacity="0.35"
      strokeWidth="1.5"
      strokeDasharray="6 6"
      className="svg-spin-slow"
    />
    <circle
      cx="32"
      cy="24"
      r="7"
      stroke="currentColor"
      strokeWidth="2.5"
      className="svg-draw"
    />
    <path
      d="M18 46C18 38.268 24.268 34 32 34C39.732 34 46 38.268 46 46"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="svg-draw-delayed"
    />
    <circle cx="14" cy="20" r="2.5" fill="currentColor" className="svg-pulse-node" />
    <circle
      cx="50"
      cy="22"
      r="2.5"
      fill="currentColor"
      className="svg-pulse-node"
      style={{ animationDelay: '0.4s' }}
    />
    <path
      d="M16.5 21L25 23.5M47.5 22.5L39 24"
      stroke="currentColor"
      strokeOpacity="0.5"
      strokeWidth="1.2"
      className="svg-draw"
    />
  </svg>
);

const CustomIconWaveform = ({ className }: IconProps) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <path
      d="M10 48H54"
      stroke="currentColor"
      strokeOpacity="0.3"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <line
      x1="16"
      y1="42"
      x2="16"
      y2="26"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      className="svg-bar"
      style={{ animationDelay: '0s' }}
    />
    <line
      x1="24"
      y1="42"
      x2="24"
      y2="18"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      className="svg-bar"
      style={{ animationDelay: '0.15s' }}
    />
    <line
      x1="32"
      y1="42"
      x2="32"
      y2="12"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      className="svg-bar"
      style={{ animationDelay: '0.3s' }}
    />
    <line
      x1="40"
      y1="42"
      x2="40"
      y2="22"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      className="svg-bar"
      style={{ animationDelay: '0.45s' }}
    />
    <line
      x1="48"
      y1="42"
      x2="48"
      y2="29"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      className="svg-bar"
      style={{ animationDelay: '0.6s' }}
    />
    <path
      d="M12 34C20 14 28 48 36 24C42 10 48 32 54 26"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeOpacity="0.85"
      className="svg-draw"
    />
  </svg>
);

const CustomIconNetwork = ({ className }: IconProps) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <path
      d="M32 14L16 28L24 48L44 46L50 26L32 14Z"
      stroke="currentColor"
      strokeOpacity="0.4"
      strokeWidth="1.5"
      className="svg-draw"
    />
    <path
      d="M16 28L44 46M50 26L24 48M32 14L32 32L44 46M32 32L16 28M32 32L50 26"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      className="svg-draw-delayed"
    />
    <circle cx="32" cy="14" r="3" fill="currentColor" className="svg-pulse-node" />
    <circle
      cx="16"
      cy="28"
      r="3"
      fill="currentColor"
      className="svg-pulse-node"
      style={{ animationDelay: '0.2s' }}
    />
    <circle
      cx="50"
      cy="26"
      r="3"
      fill="currentColor"
      className="svg-pulse-node"
      style={{ animationDelay: '0.4s' }}
    />
    <circle
      cx="24"
      cy="48"
      r="3"
      fill="currentColor"
      className="svg-pulse-node"
      style={{ animationDelay: '0.6s' }}
    />
    <circle
      cx="44"
      cy="46"
      r="3"
      fill="currentColor"
      className="svg-pulse-node"
      style={{ animationDelay: '0.8s' }}
    />
    <circle
      cx="32"
      cy="32"
      r="4.5"
      stroke="currentColor"
      strokeWidth="2"
      fill="rgba(255,255,255,0.2)"
    />
  </svg>
);

const CustomIconTrend = ({ className }: IconProps) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <path
      d="M14 20H50M14 32H50M14 44H50"
      stroke="currentColor"
      strokeOpacity="0.18"
      strokeWidth="1"
    />
    <path
      d="M12 46C20 44 22 30 30 32C38 34 40 18 52 16"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      className="svg-draw"
    />
    <path
      d="M12 46C20 44 22 30 30 32C38 34 40 18 52 16V48H12V46Z"
      fill="currentColor"
      fillOpacity="0.14"
    />
    <circle
      cx="30"
      cy="32"
      r="3.5"
      stroke="currentColor"
      strokeWidth="2"
      fill="rgba(12,26,39,0.75)"
    />
    <circle cx="52" cy="16" r="4" fill="currentColor" className="svg-pulse-node" />
  </svg>
);

const CustomIconOrbit = ({ className }: IconProps) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <ellipse
      cx="32"
      cy="32"
      rx="22"
      ry="9"
      transform="rotate(-30 32 32)"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeOpacity="0.7"
      className="svg-draw"
    />
    <ellipse
      cx="32"
      cy="32"
      rx="22"
      ry="9"
      transform="rotate(30 32 32)"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeOpacity="0.7"
      className="svg-draw-delayed"
    />
    <ellipse
      cx="32"
      cy="32"
      rx="22"
      ry="9"
      transform="rotate(90 32 32)"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeOpacity="0.4"
    />
    <circle cx="32" cy="32" r="4.5" fill="currentColor" className="svg-pulse-node" />
    <circle cx="15" cy="22" r="2.2" fill="currentColor" />
    <circle cx="49" cy="42" r="2.2" fill="currentColor" />
  </svg>
);

const CustomIconConverge = ({ className }: IconProps) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <path
      d="M12 32C12 20 26 20 32 32C38 44 52 44 52 32C52 20 38 20 32 32C26 44 12 44 12 32Z"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="svg-draw"
    />
    <circle cx="20" cy="32" r="2.5" fill="currentColor" className="svg-pulse-node" />
    <circle
      cx="44"
      cy="32"
      r="2.5"
      fill="currentColor"
      className="svg-pulse-node"
      style={{ animationDelay: '0.5s' }}
    />
    <path
      d="M32 14V50"
      stroke="currentColor"
      strokeOpacity="0.25"
      strokeWidth="1.2"
      strokeDasharray="3 4"
    />
  </svg>
);

const MATCH_STATES = [
  {
    id: 'ready',
    title: 'Ready to meet someone new',
    subtitle:
      'Pick optional interests below and click Start Matching to meet someone live.',
    Icon: CustomIconReady,
    gradient: 'from-[#ff6b6b] via-[#f59e0b] to-[#22d3ee]',
    glowColor: 'rgba(34, 211, 238, 0.35)',
    secondaryGlow: 'rgba(255, 107, 107, 0.25)',
    strokeColor: '#22d3ee',
  },
  {
    id: 'resonance',
    title: 'Finding shared frequencies',
    subtitle:
      'Tuning into music tastes, late-night thoughts, and favorite creative hobbies around you.',
    Icon: CustomIconWaveform,
    gradient: 'from-[#818cf8] via-[#c084fc] to-[#38bdf8]',
    glowColor: 'rgba(192, 132, 252, 0.35)',
    secondaryGlow: 'rgba(56, 189, 248, 0.25)',
    strokeColor: '#c084fc',
  },
  {
    id: 'constellation',
    title: 'Mapping live connections',
    subtitle:
      'Linking curious minds across borders through real-time, spontaneous conversations.',
    Icon: CustomIconNetwork,
    gradient: 'from-[#34d399] via-[#2dd4bf] to-[#38bdf8]',
    glowColor: 'rgba(45, 212, 191, 0.35)',
    secondaryGlow: 'rgba(52, 211, 153, 0.25)',
    strokeColor: '#2dd4bf',
  },
  {
    id: 'momentum',
    title: 'Discovering a new spark',
    subtitle:
      'Great conversations rise naturally. Say hello and see where the moment takes you.',
    Icon: CustomIconTrend,
    gradient: 'from-[#fbbf24] via-[#fb7185] to-[#c084fc]',
    glowColor: 'rgba(251, 113, 133, 0.35)',
    secondaryGlow: 'rgba(251, 191, 36, 0.25)',
    strokeColor: '#fb7185',
  },
  {
    id: 'alignment',
    title: 'Paths crossing smoothly',
    subtitle:
      'No pressure, no scripts—just real people sharing stories and a few good laughs.',
    Icon: CustomIconOrbit,
    gradient: 'from-[#38bdf8] via-[#818cf8] to-[#f472b6]',
    glowColor: 'rgba(129, 140, 248, 0.35)',
    secondaryGlow: 'rgba(244, 114, 182, 0.25)',
    strokeColor: '#818cf8',
  },
  {
    id: 'flow',
    title: 'Warm conversations ahead',
    subtitle:
      'Settle in and be yourself. Your next favorite chat could be one click away.',
    Icon: CustomIconConverge,
    gradient: 'from-[#f472b6] via-[#fb923c] to-[#2dd4bf]',
    glowColor: 'rgba(244, 114, 182, 0.35)',
    secondaryGlow: 'rgba(45, 212, 191, 0.25)',
    strokeColor: '#f472b6',
  },
] as const;

const CYCLE_DURATION = 2400;

export function StrangerIdleShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const transitionTimeoutRef = useRef<number | null>(null);

  const current = MATCH_STATES[activeIndex];
  const ActiveIcon = current.Icon;

  const transitionTo = useCallback(
    (nextIndex: number) => {
      if (nextIndex === activeIndex) return;
      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current);
      }
      setIsTransitioning(true);
      transitionTimeoutRef.current = window.setTimeout(() => {
        setActiveIndex(nextIndex);
        setIsTransitioning(false);
      }, 140);
    },
    [activeIndex]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      transitionTo((activeIndex + 1) % MATCH_STATES.length);
    }, CYCLE_DURATION);
    return () => window.clearInterval(timer);
  }, [activeIndex, transitionTo]);

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-5 text-center select-none sm:p-8">
      {/* Ambient flowing line-graph ribbons inside tile */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-35 dark:opacity-30">
        <svg
          className="animate-wave-scroll h-48 w-[200%] max-w-none sm:h-56"
          viewBox="0 0 1600 200"
          preserveAspectRatio="none"
        >
          <path
            d="M0 100 C 150 20, 250 180, 400 100 C 550 20, 650 180, 800 100 C 950 20, 1050 180, 1200 100 C 1350 20, 1450 180, 1600 100"
            fill="none"
            stroke={current.strokeColor}
            strokeWidth="1.6"
            className="transition-colors duration-700"
          />
          <path
            d="M0 115 C 120 175, 280 35, 400 115 C 520 175, 680 35, 800 115 C 920 175, 1080 35, 1200 115 C 1320 175, 1480 35, 1600 115"
            fill="none"
            stroke={current.strokeColor}
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="6 6"
            className="transition-colors duration-700"
          />
        </svg>
      </div>

      {/* Ambient radial glows */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[95px] transition-all duration-700 ease-out sm:h-[420px] sm:w-[420px]"
        style={{ backgroundColor: current.glowColor, opacity: 0.25 }}
      />
      <div
        className="pointer-events-none absolute top-[42%] left-[46%] h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[85px] transition-all duration-700 ease-out sm:h-72 sm:w-72"
        style={{ backgroundColor: current.secondaryGlow, opacity: 0.2 }}
      />

      {/* Main Showcase Content */}
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        {/* Custom Animated SVG Graph Badge */}
        <div className="animate-float relative mb-6 flex items-center justify-center sm:mb-8">
          <div
            className="animate-ripple absolute h-20 w-20 rounded-[24px] border sm:h-24 sm:w-24 sm:rounded-[28px]"
            style={{ borderColor: current.glowColor }}
          />
          <div
            className="animate-ripple-delayed absolute h-20 w-20 rounded-[24px] border sm:h-24 sm:w-24 sm:rounded-[28px]"
            style={{ borderColor: current.secondaryGlow }}
          />

          <div
            className={`relative h-20 w-20 overflow-hidden rounded-[24px] bg-gradient-to-br sm:h-24 sm:w-24 sm:rounded-[28px] ${current.gradient} p-[1.5px] shadow-2xl transition-all duration-500 ease-out`}
            style={{
              boxShadow: `0 18px 42px -10px ${current.glowColor}, 0 0 26px -6px ${current.secondaryGlow}`,
            }}
          >
            <div className="animate-shimmer pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent" />

            <div className="relative z-10 flex h-full w-full items-center justify-center rounded-[22.5px] bg-slate-900/45 backdrop-blur-md sm:rounded-[26.5px] dark:bg-[#0c1a27]/50">
              <div
                key={current.id}
                className={`h-12 w-12 text-white transition-all duration-150 ease-out sm:h-14 sm:w-14 ${
                  isTransitioning
                    ? 'scale-90 opacity-0'
                    : 'scale-100 opacity-100'
                }`}
              >
                <ActiveIcon className="h-full w-full drop-shadow-[0_2px_10px_rgba(255,255,255,0.28)]" />
              </div>
            </div>
          </div>
        </div>

        {/* Animated Heading */}
        <div
          className={`flex min-h-[44px] flex-col items-center transition-all duration-150 ease-out sm:min-h-[52px] ${
            isTransitioning
              ? 'translate-y-1.5 opacity-0'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <h3 className="font-display text-2xl leading-tight font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {current.title}
          </h3>
        </div>
      </div>
    </div>
  );
}
