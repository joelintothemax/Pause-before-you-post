import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Eye, HeartHandshake, MessageCircleOff, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { Section, seo } from "@/components/site/PageHeader";

export const Route = createFileRoute("/")({
  head: () => seo("Pause Before You Post — Think. Care. Then post.", "PBUP is a Nigerian campaign promoting responsible online behaviour and supporting people affected by cyberbullying.", "/"),
  component: Home,
});

const pillars = [
  { icon: Eye, title: "Pause", body: "Take a breath before you post, comment or share. Would you say it face to face?" },
  { icon: HeartHandshake, title: "Support", body: "Stand with people being targeted. A kind message or a quiet check-in matters." },
  { icon: ShieldCheck, title: "Report safely", body: "Use the PBUP app to report cyberbullying anonymously to a trained moderation team." },
];

function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 md:grid-cols-[1.15fr_1fr] md:pt-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
              <Sparkles className="h-4 w-4" /> A Nigerian anti-cyberbullying campaign
            </p>
            <h1 className="mt-6 text-5xl font-extrabold leading-[1.02] text-foreground sm:text-6xl lg:text-7xl">
              Pause<span className="text-primary">.</span> Before
              <br /> you post<span className="text-primary">.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Words online travel fast and stay long. PBUP promotes responsible online behaviour and supports people
              affected by cyberbullying. We're not against social media — we're for using it safely and kindly.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link to="/learn" className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground shadow-red transition-transform hover:-translate-y-0.5">
                Learn how to stop cyberbullying <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/get-the-app" className="inline-flex items-center justify-center gap-2 rounded-full bg-secondary px-6 py-3.5 font-semibold text-secondary-foreground transition-transform hover:-translate-y-0.5">
                <Smartphone className="h-4 w-4" /> Get the app
              </Link>
              <Link to="/safe-space" className="inline-flex items-center justify-center rounded-full border border-input px-6 py-3.5 font-semibold text-foreground hover:bg-muted">
                Explore our safe space
              </Link>
            </div>
          </div>
          <PauseCard />
        </div>
      </section>

      <section className="bg-ink text-secondary-foreground">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Three habits for a kinder timeline</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {pillars.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-2xl border border-secondary-foreground/10 bg-secondary-foreground/5 p-6">
                <Icon className="h-7 w-7 text-primary-soft" />
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-2 leading-relaxed text-secondary-foreground/75">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Section>
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">How PBUP works</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Public awareness here. Confidential reports in the app.</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              This website shares guidance and celebrates positive community moments. If you or someone you know is
              being bullied online, the PBUP Android app lets you report anonymously to our central moderation team —
              and follow your report privately.
            </p>
            <Link to="/about" className="mt-6 inline-flex items-center gap-2 font-semibold text-primary hover:underline">
              Read about our approach <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ol className="space-y-4">
            {[
              ["Learn", "Spot cyberbullying and know your options."],
              ["Report anonymously", "Use the app — no public posts, no names shared."],
              ["Moderators respond", "A central team reviews every report confidentially."],
            ].map(([t, b], i) => (
              <li key={t} className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary font-display font-bold text-primary-foreground">{i + 1}</span>
                <div className="min-w-0">
                  <h3 className="font-bold">{t}</h3>
                  <p className="text-muted-foreground">{b}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section className="pt-0">
        <div className="rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground sm:px-12">
          <h2 className="text-3xl font-bold sm:text-4xl">Bring PBUP to your school or community</h2>
          <p className="mx-auto mt-3 max-w-xl text-primary-foreground/85">Share the message, host a conversation, or reach out to work with us.</p>
          <Link to="/take-action" className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary-foreground px-6 py-3 font-semibold text-primary">
            Take action <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Section>
    </>
  );
}

function PauseCard() {
  return (
    <div className="relative mx-auto w-full max-w-sm" aria-hidden="true">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-primary-soft rotate-3" />
      <div className="rounded-[2rem] border border-border bg-card p-5 shadow-soft">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-accent" />
          <div className="space-y-1.5">
            <div className="h-2.5 w-24 rounded bg-muted" />
            <div className="h-2 w-16 rounded bg-muted" />
          </div>
        </div>
        <div className="mt-5 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
          <MessageCircleOff className="mb-2 h-5 w-5 text-primary" />
          "Before you hit post… would this hurt someone? Would you still be proud of it tomorrow?"
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-full border border-input py-2.5 text-center text-sm font-semibold">Edit</div>
          <div className="rounded-full bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground">Post kindly</div>
        </div>
      </div>
    </div>
  );
}