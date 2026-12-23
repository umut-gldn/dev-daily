const Icon = ({ size = 18, children }) => (
  <svg
    aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
  >
    {children}
  </svg>
);

export const ChevronLeft = () => <Icon><path d="M15 5l-7 7 7 7" /></Icon>;
export const ChevronRight = () => <Icon><path d="M9 5l7 7-7 7" /></Icon>;
export const ExternalArrow = ({ size }) => <Icon size={size}><path d="M7 17L17 7M9 7h8v8" /></Icon>;
export const Moon = () => <Icon><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" /></Icon>;
export const Sun = () => (
  <Icon>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Icon>
);

export const Logo = () => (
  <svg className="logo" aria-hidden="true" viewBox="0 0 48 48">
    <rect className="logo-tile" width="48" height="48" rx="12" />
    <g className="logo-lines">
      <path d="M24 9v4M11.3 14.3l2.8 2.8M36.7 14.3l-2.8 2.8" />
      <path d="M10 36h28" />
    </g>
    <path className="logo-sun" d="M14 30a10 10 0 0 1 20 0z" />
  </svg>
);
