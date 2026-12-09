import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Section, seo } from "@/components/site/PageHeader";

export const Route = createFileRoute("/privacy")({
  head: () => seo("Privacy & Safeguarding — PBUP", "Read how Pause Before You Post protects contact-form information, moderates public content and keeps cyberbullying reports confidential.", "/privacy"),
  component: Privacy,
});

const blocks: [string, string[]][] = [
  ["What this website collects", [
    "Browsing this site does not require an account.",
    "If you use the contact form, we receive the name, email, optional organisation and message you choose to send, only after you give consent.",
    "Contact messages are visible only to authorised PBUP staff and are used only to reply to you.",
  ]],
  ["How the safe space is moderated", [
    "Every photo, video or story is reviewed by an authorised PBUP content moderator before it appears.",
    "Nothing is ever published automatically.",
    "Moderators can unpublish or remove content at any time.",
  ]],
  ["Confidential reports stay confidential", [
    "Anonymous reports are made only through the PBUP Android app.",
    "Report details, evidence, reporter identities and tracking codes are never shown on this website.",
    "The public website and its gallery are kept separate from report data.",
  ]],
  ["Safeguarding", [
    "We will never publish content that identifies someone who has been targeted without appropriate consent.",
    "If you are in immediate danger, contact local emergency services or a trusted adult right away.",
  ]],
];

function Privacy() {
  return (
    <>
      <PageHeader eyebrow="Privacy & safeguarding" title="Your safety comes before everything">
        A plain-language explanation of what this website does — and doesn't — do with information.
      </PageHeader>
      <Section>
        <div className="grid gap-6 md:grid-cols-2">
          {blocks.map(([t, items]) => (
            <section key={t} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
              <h2 className="text-xl font-bold">{t}</h2>
              <ul className="mt-4 space-y-2.5 text-muted-foreground">
                {items.map((i) => (
                  <li key={i} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /><span>{i}</span></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Section>
    </>
  );
}