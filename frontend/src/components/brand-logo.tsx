import { Link } from "@tanstack/react-router";

export function BrandLogo({
  className = "",
  tagline = false,
}: {
  className?: string;
  tagline?: boolean;
}) {
  return (
    <Link to="/" className={`brand-logo ${className}`} aria-label="Street Runway home">
      <svg className="brand-logo-mark" viewBox="0 0 46 46" role="img" aria-label="SR monogram">
        <rect
          x="1"
          y="1"
          width="44"
          height="44"
          rx="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M29.7 14.2c-1.7-1.6-3.8-2.4-6.6-2.4-4.6 0-7.7 2.4-7.7 6.1 0 3.4 2.3 5 7.1 5.9 3.7.7 5 1.3 5 2.8 0 1.6-1.6 2.5-4.1 2.5-2.8 0-5.1-1-7.1-3l-3 3.6c2.5 2.4 5.9 3.7 9.9 3.7 5 0 8.3-2.3 8.3-6.3 0-3.6-2.6-5.2-7.4-6.2-3.6-.7-4.8-1.3-4.8-2.7s1.3-2.2 3.6-2.2c2.2 0 4.1.8 5.7 2.3l2.9-3.9Z"
          fill="currentColor"
        />
        <path
          d="M9 37.5h28M11.5 40.5h23"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity=".65"
        />
      </svg>
      <span className="brand-logo-copy">
        <span className="brand-logo-name">
          street<span>runway</span>
          <i>®</i>
        </span>
        {tagline && <small>STYLE, WITH A STORY</small>}
      </span>
    </Link>
  );
}
