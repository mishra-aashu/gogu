export function BrandMark({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4.5 9.2C4.5 6.88 6.38 5 8.7 5H13.3C15.62 5 17.5 6.88 17.5 9.2V12.1C17.5 14.42 15.62 16.3 13.3 16.3H9.5L6.2 18.8C5.65 19.22 4.86 18.83 4.86 18.14V15.4C4.63 14.75 4.5 14.04 4.5 13.3V9.2Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="9.2" cy="10.6" r="1.15" fill="currentColor" />
      <circle cx="13" cy="10.6" r="1.15" fill="currentColor" />
      <path
        d="M19.5 8.5L21.5 7.2V14.2L19.5 12.9"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
