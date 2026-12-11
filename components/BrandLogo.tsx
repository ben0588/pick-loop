export function BrandLogo({ className = "brand-logo-svg" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Subtle architectural tile */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="11"
        fill="var(--surface-raised)"
        stroke="var(--line-strong)"
        strokeWidth="1.5"
      />
      {/* Kinetic precision loop arc (275 deg sweep) */}
      <path
        d="M 27.6 10.6 A 11.8 11.8 0 1 1 14.4 9.6"
        stroke="var(--accent)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Directional notch / decision pointer at top-right */}
      <path
        d="M 24.4 7.6 L 29.8 10.8 L 24.6 14.2"
        stroke="var(--accent)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Inner focal decision jewel */}
      <circle cx="20" cy="20.4" r="4.6" fill="var(--seal-solid)" />
      <circle cx="18.8" cy="19.1" r="1.35" fill="#ffffff" opacity="0.82" />
    </svg>
  );
}
