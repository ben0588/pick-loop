export function BrandLogo({ className = "brand-logo-svg" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Main solid circular dial with clean 60-degree upper-right cutout */}
      <path
        d="M 16.5 19.5 L 28.4 12.6 A 13.7 13.7 0 1 1 16.5 5.8 Z"
        fill="var(--accent)"
      />
      {/* Detached winning wedge slice shifted slightly outward */}
      <path
        d="M 19.6 16.4 L 19.6 3.5 A 12.9 12.9 0 0 1 30.8 9.95 Z"
        fill="var(--seal-solid)"
      />
      {/* Crisp center pivot pinhole */}
      <circle cx="16.5" cy="19.5" r="3.1" fill="var(--bg)" />
    </svg>
  );
}
