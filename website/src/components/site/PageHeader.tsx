import type { ReactNode } from "react";

const SITE_URL = "https://pause-before-you-post-website.netlify.app";

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section className="border-b border-border bg-muted/50">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-[1.08] text-foreground sm:text-5xl">{title}</h1>
        {children && <div className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{children}</div>}
      </div>
    </section>
  );
}

export function Section({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 ${className}`}>{children}</section>;
}

export function GuidanceNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
      <span className="font-semibold text-foreground">General guidance: </span>
      {children}
    </p>
  );
}

export function seo(title: string, description: string, path = "/") {
  const canonical = `${SITE_URL}${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonical },
      { property: "og:site_name", content: "Pause Before You Post" },
      { property: "og:locale", content: "en_NG" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: canonical }],
  };
}
