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
      <path d="M20 44V20h4.6l14.8 16.4V20H44v24h-4.6L24.6 27.6V44z" fill="#fff" />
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
