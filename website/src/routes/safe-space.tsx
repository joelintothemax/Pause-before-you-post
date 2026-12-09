import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ImageIcon } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, Section, seo } from "@/components/site/PageHeader";
import { publishedMediaQuery, type SiteMedia } from "@/lib/site-content";

export const Route = createFileRoute("/safe-space")({
  head: () => seo("Our Safe Space — PBUP", "Explore approved Pause Before You Post campaign photos, videos, events and positive stories from a kinder online community.", "/safe-space"),
  loader: ({ context }) => context.queryClient.ensureQueryData(publishedMediaQuery),
  component: SafeSpace,
});

function SafeSpace() {
  const { data } = useSuspenseQuery(publishedMediaQuery);
  const [open, setOpen] = useState<SiteMedia | null>(null);
  const items = data.state === "ok" ? data.data : [];
  return (
    <>
      <PageHeader eyebrow="Our safe space" title="Moments from a kinder online community">
        Every item here has been approved by a PBUP content moderator. Reports and private case details never appear here.
      </PageHeader>
      <Section>
        {data.state === "error" && <p role="alert" className="text-destructive">{data.message}</p>}
        {items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-input bg-card p-10 text-center">
            <ImageIcon className="mx-auto h-10 w-10 text-primary" />
            <h2 className="mt-4 text-2xl font-bold">Our gallery is coming soon</h2>
            <p className="mx-auto mt-2 max-w-md text-muted-foreground">
              Campaign photos, videos and community stories will appear here once our team approves them.
            </p>
            <p className="mt-8 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Example layout — not real content</p>
            <div className="mt-3 grid gap-4 opacity-60 sm:grid-cols-3" aria-hidden="true">
              {[0, 1, 2].map((i) => <div key={i} className="aspect-[4/3] rounded-2xl bg-muted" />)}
            </div>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => setOpen(m)} className="block w-full overflow-hidden rounded-2xl border border-border bg-card text-left shadow-soft">
                  <div className="aspect-[4/3] bg-muted">
                    {m.url && (m.media_type === "image"
                      ? <img src={m.url} alt={m.title} loading="lazy" className="h-full w-full object-cover" />
                      : <video src={m.url} preload="none" className="h-full w-full object-cover" />)}
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-semibold uppercase text-primary">{m.category}</p>
                    <h3 className="mt-1 font-bold">{m.title}</h3>
                    {m.event_date && <p className="text-sm text-muted-foreground">{new Date(m.event_date).toLocaleDateString("en-NG")}</p>}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{open?.title}</DialogTitle>
          {open?.url && (open.media_type === "image"
            ? <img src={open.url} alt={open.title} className="max-h-[70vh] w-full rounded-xl object-contain" />
            : <video src={open.url} controls className="w-full rounded-xl" />)}
          {open?.caption && <p className="text-muted-foreground">{open.caption}</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}