import { createFileRoute, Link } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { GuidanceNote, PageHeader, Section, seo } from "@/components/site/PageHeader";

export const Route = createFileRoute("/learn")({
  head: () => seo("Fight Cyberbullying — PBUP guidance", "Practical cyberbullying guidance for students in Nigeria: recognise online bullying, protect yourself, support a friend and report safely.", "/learn"),
  component: Learn,
});

const topics: { id: string; title: string; points: string[] }[] = [
  {
    id: "recognise",
    title: "Recognising cyberbullying",
    points: [
      "Repeated hurtful messages, comments or DMs aimed at one person.",
      "Sharing embarrassing photos, videos or screenshots without permission.",
      "Spreading rumours, or creating fake accounts to mock or impersonate someone.",
      "Deliberately leaving someone out of group chats to hurt them.",
      "Threats, or pressure to send private images.",
    ],
  },
  {
    id: "targeted",
    title: "If you're being targeted",
    points: [
      "It's not your fault. You don't have to handle it alone.",
      "Don't reply in anger — responding can make things escalate.",
      "Use block, mute and restrict tools on the platform.",
      "Report the content to the platform, and report it anonymously in the PBUP app.",
      "Tell someone you trust: a parent, guardian, teacher or school counsellor.",
    ],
  },
  {
    id: "support",
    title: "How to support someone",
    points: [
      "Reach out privately: \"I saw what happened. Are you okay?\"",
      "Don't like, share or forward hurtful posts — not even to criticise them.",
      "If it feels safe, post something kind or don't add to the pile-on.",
      "Encourage them to talk to a trusted adult, and offer to go with them.",
    ],
  },
  {
    id: "think",
    title: "Think before you post",
    points: [
      "Would I say this to their face?",
      "Could this embarrass, scare or exclude someone?",
      "Is this true, and is it mine to share?",
      "Would I be okay with my family or future employer seeing it?",
      "Am I posting because I'm angry right now? Wait and come back later.",
    ],
  },
  {
    id: "evidence",
    title: "Preserving evidence safely",
    points: [
      "Take screenshots showing the message, the username and the date.",
      "Keep links to the posts or profiles involved.",
      "Store evidence somewhere private; don't repost it publicly.",
      "Never forward or keep intimate images of anyone, even as \"evidence\" — tell a trusted adult instead.",
      "Share evidence only through the PBUP app or with a trusted adult or school authority.",
    ],
  },
  {
    id: "help",
    title: "When to get help from an adult or school",
    points: [
      "You feel unsafe, scared or unable to stop thinking about it.",
      "Someone threatens you or your family, or asks for private images.",
      "It's happening at school or involves classmates.",
      "You feel hopeless or think about hurting yourself — talk to someone you trust immediately.",
    ],
  },
];

function Learn() {
  return (
    <>
      <PageHeader eyebrow="Fight cyberbullying" title="Know the signs. Know your options.">
        Clear, practical steps for young people, friends and anyone who wants to make the internet kinder.
      </PageHeader>
      <Section>
        <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="On this page" className="hidden lg:block">
            <ul className="sticky top-24 space-y-2 text-sm">
              {topics.map((t) => (
                <li key={t.id}><a href={`#${t.id}`} className="text-muted-foreground hover:text-primary">{t.title}</a></li>
              ))}
            </ul>
          </nav>
          <div className="space-y-6">
            <GuidanceNote>
              This is general advice, not legal or medical advice. If you are in immediate danger, contact local
              emergency services or a trusted adult straight away.
            </GuidanceNote>
            <Accordion type="multiple" defaultValue={["recognise", "targeted"]} className="space-y-3">
              {topics.map((t) => (
                <AccordionItem key={t.id} value={t.id} id={t.id} className="scroll-mt-24 rounded-2xl border border-border bg-card px-5">
                  <AccordionTrigger className="text-left font-display text-lg font-bold hover:no-underline">{t.title}</AccordionTrigger>
                  <AccordionContent>
                    <ul className="space-y-2.5 pb-2">
                      {t.points.map((p) => (
                        <li key={p} className="flex gap-3 text-base text-muted-foreground">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <div className="rounded-2xl bg-ink p-6 text-secondary-foreground">
              <h2 className="text-xl font-bold">Need to report something?</h2>
              <p className="mt-1 text-secondary-foreground/80">Reports are made anonymously in the PBUP Android app — not on this website.</p>
              <Link to="/get-the-app" className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">About the app</Link>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}