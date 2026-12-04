import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { getSupabase, MEDIA_BUCKET } from "./supabase";

export type MediaStatus = "draft" | "pending_review" | "published" | "unpublished";

export type SiteMedia = {
  id: string;
  title: string;
  caption: string | null;
  category: string;
  tags: string[];
  media_type: "image" | "video";
  storage_path: string;
  event_date: string | null;
  status: MediaStatus;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  published_at: string | null;
  url?: string | null;
};

export type Loadable<T> =
  | { state: "ok"; data: T }
  | { state: "not-connected" }
  | { state: "error"; message: string };

export const MEDIA_CATEGORIES = [
  "Campaign photos",
  "Awareness campaigns",
  "Events",
  "Community stories",
  "Videos",
] as const;

export const MEDIA_COLUMNS =
  "id,title,caption,category,tags,media_type,storage_path,event_date,status,created_at,updated_at,submitted_at,reviewed_at,published_at";

export async function attachSignedUrls(items: SiteMedia[]): Promise<SiteMedia[]> {
  const sb = getSupabase();
  if (!sb || items.length === 0) return items;
  const { data } = await sb.storage
    .from(MEDIA_BUCKET)
    .createSignedUrls(
      items.map((i) => i.storage_path),
      60 * 60,
    );
  const byPath = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return items.map((i) => ({ ...i, url: byPath.get(i.storage_path) ?? null }));
}

/** Public gallery: RLS only returns rows with status = 'published'; the filter is belt-and-braces. */
export async function fetchPublishedMedia(): Promise<Loadable<SiteMedia[]>> {
  const sb = getSupabase();
  if (!sb) return { state: "not-connected" };
  const { data, error } = await sb
    .from("pbup_site_media")
    .select(MEDIA_COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(60);
  if (error) return { state: "error", message: "We couldn't load the safe space right now." };
  return { state: "ok", data: await attachSignedUrls((data ?? []) as SiteMedia[]) };
}

export const publishedMediaQuery = queryOptions({
  queryKey: ["site", "media", "published"],
  queryFn: fetchPublishedMedia,
});

/** Admin-configured Android download URL. null until a real APK link is saved. */
export async function fetchAndroidAppUrl(): Promise<Loadable<string | null>> {
  const sb = getSupabase();
  if (!sb) return { state: "not-connected" };
  const { data, error } = await sb
    .from("pbup_site_settings")
    .select("value")
    .eq("key", "android_app_url")
    .maybeSingle();
  if (error) return { state: "error", message: "Download details are unavailable right now." };
  const parsed = z.url({ protocol: /^https$/ }).safeParse(data?.value ?? "");
  return { state: "ok", data: parsed.success ? parsed.data : null };
}

export const androidAppUrlQuery = queryOptions({
  queryKey: ["site", "settings", "android_app_url"],
  queryFn: fetchAndroidAppUrl,
});

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Please tell us your name").max(100),
  email: z.email("Enter a valid email address").max(255),
  organisation: z.string().trim().max(150).optional().or(z.literal("")),
  topic: z.enum(["school_awareness", "community", "volunteer", "media", "other"]),
  message: z.string().trim().min(10, "Please write at least 10 characters").max(2000),
  consent: z.literal(true, { error: "Please agree so we can reply to you" }),
});
export type ContactInput = z.infer<typeof contactSchema>;

export async function submitContact(input: ContactInput): Promise<{ ok: true } | { ok: false; message: string }> {
  const sb = getSupabase();
  if (!sb) return { ok: false, message: "Messages can't be sent yet — the site isn't connected to its database." };
  const { error } = await sb.from("pbup_site_contact_messages").insert({
    name: input.name,
    email: input.email,
    organisation: input.organisation || null,
    topic: input.topic,
    message: input.message,
    consent: true,
  });
  if (error) return { ok: false, message: "Your message didn't send. Please try again shortly." };
  return { ok: true };
}