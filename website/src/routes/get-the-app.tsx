import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Smartphone } from "lucide-react";
import { PageHeader, Section, seo } from "@/components/site/PageHeader";
import { androidAppUrlQuery } from "@/lib/site-content";

export const Route = createFileRoute("/get-the-app")({
  head: () => seo("Get the PBUP App — Android", "Report cyberbullying anonymously and track your report privately with the PBUP Android app."),
  loader: ({ context }) => context.queryClient.ensureQueryData(androidAppUrlQuery),
  component: GetApp,
});

function GetApp() {
  const { data } = useSuspenseQuery(androidAppUrlQuery);
  const url = data.state === "ok" ? data.data : null;
  return (
    <>
      <PageHeader eyebrow="Get the app" title="Report safely. Stay anonymous.">
        The PBUP Android app lets you report cyberbullying to our central moderation team without giving your name, then follow your report privately with your own tracking code.
      </PageHeader>
      <Section>
        <div className="rounded-3xl bg-ink p-8 text-secondary-foreground sm:p-12">
          <Smartphone className="h-10 w-10 text-primary-soft" />
          <h2 className="mt-4 text-3xl font-bold">PBUP for Android</h2>
          {url ? (
            <a href={url} className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground shadow-red">
              <Download className="h-5 w-5" /> Download for Android
            </a>
          ) : (
            <p className="mt-6 inline-block rounded-full bg-secondary-foreground/10 px-5 py-3 font-semibold">Android app download coming soon</p>
          )}
          <p className="mt-4 text-sm text-secondary-foreground/70">iOS version planned for later.</p>
        </div>
      </Section>
    </>
  );
}