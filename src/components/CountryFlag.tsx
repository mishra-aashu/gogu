interface CountryFlagProps {
  code?: string | null;
  className?: string;
}

const FLAG_SVGS: Record<string, () => React.JSX.Element> = {
  IN: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="5.33" fill="#FF9933" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.67" width="24" height="5.33" fill="#138808" />
      <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth="0.7" />
      <circle cx="12" cy="8" r="0.5" fill="#000080" />
    </svg>
  ),
  US: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#FFFFFF" />
      <rect y="0" width="24" height="2.3" fill="#B22234" />
      <rect y="4.6" width="24" height="2.3" fill="#B22234" />
      <rect y="9.2" width="24" height="2.3" fill="#B22234" />
      <rect y="13.7" width="24" height="2.3" fill="#B22234" />
      <rect width="11" height="9.2" fill="#3C3B6E" />
      <circle cx="3" cy="2.5" r="0.7" fill="#FFF" />
      <circle cx="6" cy="2.5" r="0.7" fill="#FFF" />
      <circle cx="9" cy="2.5" r="0.7" fill="#FFF" />
      <circle cx="4.5" cy="4.6" r="0.7" fill="#FFF" />
      <circle cx="7.5" cy="4.6" r="0.7" fill="#FFF" />
      <circle cx="3" cy="6.7" r="0.7" fill="#FFF" />
      <circle cx="6" cy="6.7" r="0.7" fill="#FFF" />
      <circle cx="9" cy="6.7" r="0.7" fill="#FFF" />
    </svg>
  ),
  GB: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#012169" />
      <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
      <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.6" />
      <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4.5" />
      <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.6" />
    </svg>
  ),
  CA: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="6" height="16" fill="#D80621" />
      <rect x="6" width="12" height="16" fill="#FFFFFF" />
      <rect x="18" width="6" height="16" fill="#D80621" />
      <path d="M12 3.5L13.2 6.8L16 6.2L14.3 8.8L15.4 10.2L12.6 9.8L12.4 12.6H11.6L11.4 9.8L8.6 10.2L9.7 8.8L8 6.2L10.8 6.8Z" fill="#D80621" />
    </svg>
  ),
  AU: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#012169" />
      <rect width="10" height="7" fill="#012169" />
      <path d="M5 0V7M0 3.5H10" stroke="#FFF" strokeWidth="1.8" />
      <path d="M5 0V7M0 3.5H10" stroke="#C8102E" strokeWidth="1" />
      <circle cx="17" cy="4.5" r="1" fill="#FFF" />
      <circle cx="20" cy="7.5" r="0.9" fill="#FFF" />
      <circle cx="15" cy="9" r="0.9" fill="#FFF" />
      <circle cx="18" cy="12" r="1.1" fill="#FFF" />
      <circle cx="5" cy="11.5" r="1.4" fill="#FFF" />
    </svg>
  ),
  DE: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="5.33" fill="#000000" />
      <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
      <rect y="10.67" width="24" height="5.33" fill="#FFCE00" />
    </svg>
  ),
  FR: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="8" height="16" fill="#0055A4" />
      <rect x="8" width="8" height="16" fill="#FFFFFF" />
      <rect x="16" width="8" height="16" fill="#EF4135" />
    </svg>
  ),
  JP: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#FFFFFF" />
      <circle cx="12" cy="8" r="4.2" fill="#BC002D" />
    </svg>
  ),
  KR: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#FFFFFF" />
      <path d="M12 4A4 4 0 0 1 12 12A2 2 0 0 1 12 8A2 2 0 0 0 12 4Z" fill="#CD2E3A" />
      <path d="M12 12A4 4 0 0 1 12 4A2 2 0 0 1 12 8A2 2 0 0 0 12 12Z" fill="#0047A0" />
    </svg>
  ),
  BR: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#009B3A" />
      <polygon points="12,2 21,8 12,14 3,8" fill="#FFDF00" />
      <circle cx="12" cy="8" r="3" fill="#002776" />
    </svg>
  ),
  AE: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect x="6" width="18" height="5.33" fill="#00732F" />
      <rect x="6" y="5.33" width="18" height="5.34" fill="#FFFFFF" />
      <rect x="6" y="10.67" width="18" height="5.33" fill="#000000" />
      <rect width="6" height="16" fill="#FF0000" />
    </svg>
  ),
  SG: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="8" fill="#EF3340" />
      <rect y="8" width="24" height="8" fill="#FFFFFF" />
      <circle cx="5.5" cy="4" r="2.2" fill="#FFFFFF" />
      <circle cx="6.4" cy="4" r="1.8" fill="#EF3340" />
    </svg>
  ),
  PK: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="6" height="16" fill="#FFFFFF" />
      <rect x="6" width="18" height="16" fill="#01411C" />
      <circle cx="15" cy="8" r="3.4" fill="#FFFFFF" />
      <circle cx="16.1" cy="7.3" r="2.8" fill="#01411C" />
    </svg>
  ),
  BD: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#006A4E" />
      <circle cx="10.5" cy="8" r="4.2" fill="#F42A41" />
    </svg>
  ),
  NP: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#0F172A" />
      <polygon points="5,2 17,8 9,8 18,14 5,14" fill="#DC143C" stroke="#003893" strokeWidth="1.2" />
    </svg>
  ),
  LK: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="4" height="16" fill="#00534E" />
      <rect x="4" width="4" height="16" fill="#EB7400" />
      <rect x="8" width="16" height="16" fill="#8D153A" stroke="#FFBE29" strokeWidth="1.4" />
    </svg>
  ),
  ID: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="8" fill="#CE1126" />
      <rect y="8" width="24" height="8" fill="#FFFFFF" />
    </svg>
  ),
  IT: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="8" height="16" fill="#009246" />
      <rect x="8" width="8" height="16" fill="#FFFFFF" />
      <rect x="16" width="8" height="16" fill="#CE2B37" />
    </svg>
  ),
  ES: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="4" fill="#AA151B" />
      <rect y="4" width="24" height="8" fill="#F1BF00" />
      <rect y="12" width="24" height="4" fill="#AA151B" />
    </svg>
  ),
  NL: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="5.33" fill="#AE1C28" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.67" width="24" height="5.33" fill="#21468B" />
    </svg>
  ),
  UA: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="8" fill="#005BBB" />
      <rect y="8" width="24" height="8" fill="#FFD500" />
    </svg>
  ),
  PL: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="8" fill="#FFFFFF" />
      <rect y="8" width="24" height="8" fill="#DC143C" />
    </svg>
  ),
  SE: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#006AA7" />
      <path d="M8 0V16M0 8H24" stroke="#FECC00" strokeWidth="3" />
    </svg>
  ),
  CH: () => (
    <svg viewBox="0 0 24 16" className="h-full w-full">
      <rect width="24" height="16" fill="#FF0000" />
      <rect x="10.5" y="3.5" width="3" height="9" fill="#FFFFFF" />
      <rect x="7.5" y="6.5" width="9" height="3" fill="#FFFFFF" />
    </svg>
  ),
};

function hashCodeColor(code: string): [string, string] {
  const palettes: [string, string][] = [
    ['#0ea5e9', '#10b981'],
    ['#f97316', '#ec4899'],
    ['#06b6d4', '#3b82f6'],
    ['#10b981', '#84cc16'],
    ['#f43f5e', '#f59e0b'],
  ];
  const sum = code
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return palettes[sum % palettes.length];
}

export function CountryFlag({ code, className = '' }: CountryFlagProps) {
  const clean = (code ?? '').trim().toUpperCase();
  const Renderer = clean ? FLAG_SVGS[clean] : undefined;

  if (Renderer) {
    return (
      <span
        aria-label={clean}
        className={`inline-flex h-4 w-6 shrink-0 overflow-hidden rounded-[4px] ring-1 ring-black/15 dark:ring-white/20 ${className}`}
      >
        <Renderer />
      </span>
    );
  }

  const [c1, c2] = hashCodeColor(clean || 'GL');
  return (
    <span
      aria-label={clean || 'Country'}
      style={{ backgroundImage: `linear-gradient(135deg, ${c1}, ${c2})` }}
      className={`font-mono-tech inline-flex h-4 min-w-6 shrink-0 items-center justify-center rounded-[4px] px-1 text-[9px] font-bold tracking-tight text-white ring-1 ring-black/10 dark:ring-white/20 ${className}`}
    >
      {clean || 'GL'}
    </span>
  );
}
