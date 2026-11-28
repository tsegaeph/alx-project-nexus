import { Link } from "react-router-dom";

export function LogoMark({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="nexus-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b4ff5" />
          <stop offset=".55" stopColor="#7a5cff" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#nexus-logo)" />
      {/* Shopping bag with a smile */}
      <path d="M22.5 27v-4.5a9.5 9.5 0 0 1 19 0V27" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M13.5 25h37l-2.6 19.6a5 5 0 0 1-5 4.4H21.1a5 5 0 0 1-5-4.4z" fill="#fff" />
      <circle cx="22.5" cy="30" r="2" fill="#5a4ff8" />
      <circle cx="41.5" cy="30" r="2" fill="#5a4ff8" />
      <path d="M25.5 35.5a6.5 6.5 0 0 0 13 0" fill="none" stroke="#5a4ff8" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ to = "/", suffix, onClick }) {
  return (
    <Link to={to} className="logo" onClick={onClick} aria-label="Nexus home">
      <LogoMark />
      <span className="logo__text">Nexus</span>
      {suffix && <span className="logo__suffix">{suffix}</span>}
    </Link>
  );
}
