import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Smartphone } from "lucide-react";
import { PageHeader, Section, seo } from "@/components/site/PageHeader";
import { androidAppUrlQuery } from "@/lib/site-content";

// Public GitHub Release asset supplied for the PBUP Android app.
const ANDROID_APP_DOWNLOAD_URL =
  "https://github.com/joelintothemax/Pause-before-you-post/releases/download/v1.0.0/PauseBeforeYouPost-android-updated-9cc8943-debug.apk";

export const Route = createFileRoute("/get-the-app")({
  head: () =>
    seo(
      "Get the PBUP App — Android",
      "Download the Pause Before You Post Android app in Nigeria. Learn how to report cyberbullying anonymously and track your report privately.",
      "/get-the-app",
    ),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(androidAppUrlQuery),
  component: GetApp,
});

function GetApp() {
  const { data } = useSuspenseQuery(androidAppUrlQuery);
  // Keep the admin-configured URL available as an override; use the published
  // GitHub Release asset whenever no valid custom URL has been configured.
  const url =
    data.state === "ok" && data.data
      ? data.data
      : ANDROID_APP_DOWNLOAD_URL;

  return (
    <>
      <PageHeader
        eyebrow="Get the app"
        title="Report safely. Stay anonymous."
      >
        The PBUP Android app lets you report cyberbullying to our central
        moderation team without giving your name, then follow your report
        privately with your own tracking code.
      </PageHeader>
      <Section>
        <div className="rounded-3xl bg-ink p-8 text-secondary-foreground sm:p-12">
          <Smartphone className="h-10 w-10 text-primary-soft" />
          <h2 className="mt-4 text-3xl font-bold">PBUP for Android</h2>
          <p className="mt-3 max-w-xl leading-relaxed text-secondary-foreground/75">
            Download the Android app and join the movement for safer, kinder
            online communities.
          </p>
          <a
            href={url}
            download
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground shadow-red transition-transform hover:-translate-y-0.5"
          >
            <Download className="h-5 w-5" /> Download the Android app
          </a>
          <p className="mt-4 text-sm text-secondary-foreground/70">
            Android app · Free download · iOS version planned for later.
          </p>
          <p className="mt-2 text-xs text-secondary-foreground/55">
            After downloading, open the APK file on your Android device and
            follow the installation prompts.
          </p>
        </div>
      </Section>
    </>
  );
}
