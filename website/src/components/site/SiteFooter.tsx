import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-secondary-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo inverted />
          <p className="mt-4 text-sm leading-relaxed text-secondary-foreground/75">
            A Nigerian campaign for kinder, safer and more responsible social media use — and support for anyone
            affected by cyberbullying.
          </p>
          <p className="mt-4 text-xs text-secondary-foreground/60">
            If you are in immediate danger, contact local emergency services or a trusted adult right away.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-secondary-foreground/60">Explore</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/about" className="hover:text-primary-soft">About PBUP</Link></li>
            <li><Link to="/learn" className="hover:text-primary-soft">Fight cyberbullying</Link></li>
            <li><Link to="/safe-space" className="hover:text-primary-soft">Our safe space</Link></li>
            <li><Link to="/get-the-app" className="hover:text-primary-soft">Get the app</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-secondary-foreground/60">Get involved</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/take-action" className="hover:text-primary-soft">Take action &amp; contact</Link></li>
            <li><Link to="/privacy" className="hover:text-primary-soft">Privacy &amp; safeguarding</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-secondary-foreground/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-secondary-foreground/60 sm:flex-row sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Pause Before You Post. Not against social media — for using it well.</p>
          <p>Reports are made only through the PBUP Android app, never on this website.</p>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-7 pt-3 text-center sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-secondary-foreground/70 sm:text-base">
            Website Credits
          </p>
          <div className="mt-3 flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-10">
            <p className="text-base font-semibold text-secondary-foreground sm:text-lg">
              <span className="text-primary-soft">Frontend:</span> Emelike Emmanuel
            </p>
            <p className="text-base font-semibold text-secondary-foreground sm:text-lg">
              <span className="text-primary-soft">Backend:</span> Thomas Sewanu
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}