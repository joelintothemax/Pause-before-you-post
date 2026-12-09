import { createFileRoute, Link } from "@tanstack/react-router";
import { Globe2, Lock } from "lucide-react";
import { PageHeader, Section, seo } from "@/components/site/PageHeader";

export const Route = createFileRoute("/about")({
  head: () => seo("About PBUP — Pause Before You Post", "Learn about PBUP, a Nigerian campaign for cyberbullying prevention, safer social media and confidential anonymous reporting.", "/about"),
  component: About,
});

const values = [
  ["Kindness first", "We encourage empathy in every comment, post and share."],
  ["Safety and confidentiality", "Reports stay private. Nobody's identity is put on display."],
  ["Responsible, not restrictive", "Social media can be great. We help people use it well."],
  ["Youth voice", "Built with and for students and young social media users."],
];

function About() {
  return (
    <>
      <PageHeader eyebrow="About PBUP" title="A campaign for a safer, kinder online Nigeria">
        Pause Before You Post (PBUP) encourages people to think before they post and gives anyone affected by
        cyberbullying a safe, anonymous way to ask for help.
      </PageHeader>
      <Section>
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">Our mission</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              To reduce cyberbullying among students and social media users by building better online habits, and to
              make sure people who are targeted know they are not alone and have somewhere safe to turn.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {values.map(([t, b]) => (
              <li key={t} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <h3 className="font-bold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{b}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <section className="bg-muted/60">
        <Section>
          <h2 className="text-3xl font-bold">How the initiative works</h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-4">
            {[
              ["Awareness", "Campaigns, school visits and this website share practical guidance."],
              ["Anonymous reporting", "Through the PBUP Android app, people can report cyberbullying without giving their name."],
              ["Central moderation", "A dedicated PBUP moderation team reviews reports confidentially."],
              ["Private follow-up", "Reporters can track their own report privately in the app."],
            ].map(([t, b], i) => (
              <li key={t} className="rounded-2xl bg-card p-5">
                <span className="font-display text-3xl font-extrabold text-primary">0{i + 1}</span>
                <h3 className="mt-2 font-bold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{b}</p>
              </li>
            ))}
          </ol>
        </Section>
      </section>
      <Section>
        <h2 className="text-3xl font-bold">Two separate spaces, on purpose</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6">
            <Globe2 className="h-7 w-7 text-primary" />
            <h3 className="mt-3 text-xl font-bold">Public awareness content</h3>
            <p className="mt-2 text-muted-foreground">
              This website and our safe space gallery: guidance, campaign photos, events and positive stories. Every
              item is approved by a content moderator before anyone can see it.
            </p>
          </div>
          <div className="rounded-2xl bg-ink p-6 text-secondary-foreground">
            <Lock className="h-7 w-7 text-primary-soft" />
            <h3 className="mt-3 text-xl font-bold">Confidential reports</h3>
            <p className="mt-2 text-secondary-foreground/80">
              Reports, evidence and tracking codes live only in the PBUP app and the moderation team's private tools.
              They are never shown on this website.
            </p>
          </div>
        </div>
        <Link to="/privacy" className="mt-6 inline-block font-semibold text-primary hover:underline">How we protect your privacy →</Link>
      </Section>
    </>
  );
}