import { Link } from "@tanstack/react-router";

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <rect x="21" y="18" width="8" height="28" rx="3" className="fill-primary-foreground" />
      <rect x="35" y="18" width="8" height="28" rx="3" className="fill-primary-foreground" />
    </svg>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Pause Before You Post — home">
      <LogoMark />
      <span className="leading-none">
        <span className={`block font-display text-lg font-bold ${inverted ? "text-secondary-foreground" : "text-foreground"}`}>
          PBUP
        </span>
        <span className={`block text-[11px] font-medium ${inverted ? "text-secondary-foreground/70" : "text-muted-foreground"}`}>
          Pause Before You Post
        </span>
      </span>
    </Link>
  );
}