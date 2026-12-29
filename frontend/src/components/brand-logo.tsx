import { Link } from "@tanstack/react-router";

export function BrandLogo({ className = "", tagline = false }: { className?: string; tagline?: boolean }) {
  return (
    <Link to="/" className={`sr-logo ${className}`} aria-label="StreetRunway home">
      <b aria-hidden="true">S</b>
      <span>StreetRunway{tagline && <small>Wear Your Style</small>}</span>
    </Link>
  );
}
