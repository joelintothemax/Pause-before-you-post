import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader, Section, seo } from "@/components/site/PageHeader";
import { contactSchema, submitContact } from "@/lib/site-content";

export const Route = createFileRoute("/take-action")({
  head: () => seo("Take Action & Contact — PBUP", "Bring the Pause Before You Post cyberbullying awareness campaign to your school or community in Nigeria.", "/take-action"),
  component: TakeAction,
});

const field = "mt-1 w-full rounded-xl border border-input bg-card px-3 py-2.5";

function TakeAction() {
  const [busy, setBusy] = useState(false);
  const [started] = useState(() => Date.now());
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("website") || Date.now() - started < 3000) return;
    const parsed = contactSchema.safeParse({
      name: f.get("name"), email: f.get("email"), organisation: f.get("organisation"),
      topic: f.get("topic"), message: f.get("message"), consent: f.get("consent") === "on",
    });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Please check the form"); return; }
    const form = e.currentTarget;
    setBusy(true);
    try {
      const r = await submitContact(parsed.data);
      if (r.ok) { toast.success("Thanks — we'll be in touch."); form.reset(); } else toast.error(r.message);
    } catch {
      toast.error("Your message didn't send. Please try again shortly.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader eyebrow="Take action" title="Be part of a kinder online Nigeria">
        Share the message, start a conversation at school, or reach out to work with us.
      </PageHeader>
      <Section>
        <div className="grid gap-10 md:grid-cols-2">
          <ul className="space-y-4">
            {[["Share the message", "Post \"Pause Before You Post\" and invite friends to think first."],
              ["School awareness", "Ask a teacher or club to host a PBUP session."],
              ["Community", "Bring the conversation to youth groups and communities."]].map(([t, b]) => (
              <li key={t} className="rounded-2xl border border-border bg-card p-5"><h2 className="font-bold">{t}</h2><p className="text-muted-foreground">{b}</p></li>
            ))}
          </ul>
          <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-soft">
            <p className="rounded-xl bg-primary-soft p-3 text-sm">This form is not for reporting cyberbullying. To report anonymously, use the PBUP Android app.</p>
            <label className="block text-sm font-medium">Name<input name="name" required maxLength={100} className={field} /></label>
            <label className="block text-sm font-medium">Email<input name="email" type="email" required maxLength={255} className={field} /></label>
            <label className="block text-sm font-medium">Organisation (optional)<input name="organisation" maxLength={150} className={field} /></label>
            <label className="block text-sm font-medium">Topic
              <select name="topic" className={field} defaultValue="school_awareness">
                <option value="school_awareness">School awareness</option><option value="community">Community</option>
                <option value="volunteer">Volunteering</option><option value="media">Media</option><option value="other">Other</option>
              </select></label>
            <label className="block text-sm font-medium">Message<textarea name="message" required minLength={10} maxLength={2000} rows={5} className={field} /></label>
            <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <label className="flex gap-2 text-sm"><input type="checkbox" name="consent" required /> I agree PBUP may use these details to reply to me.</label>
            <button disabled={busy} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">{busy ? "Sending…" : "Send message"}</button>
          </form>
        </div>
      </Section>
    </>
  );
}