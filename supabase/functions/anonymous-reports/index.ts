import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import { evidenceMetadataMatches } from "./evidence-validation.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const allowedOrigins = new Set(
  (Deno.env.get("PBP_ALLOWED_ORIGINS") ?? "").split(",").map((origin) => origin.trim()).filter(Boolean),
);

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders });
}

function randomHex(bytes: number): string {
  const value = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(value, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function fingerprint(req: Request): Promise<string> {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || req.headers.get("cf-connecting-ip")
    || "unknown";
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(serviceKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(forwarded));
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function rateLimit(req: Request, operation: "submit" | "track" | "evidence_prepare", max: number): Promise<boolean> {
  const now = new Date();
  const windowMs = 15 * 60 * 1000;
  const start = new Date(Math.floor(now.getTime() / windowMs) * windowMs).toISOString();
  const { data, error } = await db.rpc("consume_report_rate_limit", {
    p_operation: operation,
    p_fingerprint_hash: await fingerprint(req),
    p_window_start: start,
    p_max_requests: max,
  });
  if (error) {
    console.error("Rate limit check failed", error.message);
    return false;
  }
  return data === true;
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!req.headers.get("content-type")?.toLowerCase().includes("application/json")) return json({ error: "Send a JSON request." }, 415);

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }
  if (new TextEncoder().encode(rawBody).length > 20_000) return json({ error: "Request is too large." }, 413);

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid JSON");
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: "Invalid JSON request." }, 400);
  }

  const action = body.action;
  if (action === "categories") {
    const { data, error } = await db.from("report_categories").select("id, area, slug, label, sort_order")
      .eq("active", true).order("sort_order", { ascending: true });
    if (error) {
      console.error("Category lookup failed", error.message);
      return json({ error: "Unable to load categories." }, 500);
    }
    return json({ categories: data ?? [] });
  }

  if (action === "submit") {
    if (!await rateLimit(req, "submit", 5)) return json({ error: "Too many attempts. Please wait 15 minutes and try again." }, 429);
    const area = body.area;
    const categoryId = body.category_id;
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const urgency = body.urgency ?? "normal";
    const incidentDate = body.incident_date ?? null;
    const school = typeof body.school_or_organization === "string" ? body.school_or_organization.trim() : null;
    const platform = typeof body.social_platform === "string" ? body.social_platform.trim() : null;

    if (area !== "school" && area !== "social_media") return json({ error: "Choose a valid report area." }, 400);
    if (typeof categoryId !== "string" || !/^[0-9a-f-]{36}$/i.test(categoryId)) return json({ error: "Choose a valid category." }, 400);
    if (description.length < 20 || description.length > 12000) return json({ error: "Description must be between 20 and 12,000 characters." }, 400);
    if (!["normal", "high", "urgent"].includes(String(urgency))) return json({ error: "Choose a valid urgency." }, 400);
    if (incidentDate !== null && (typeof incidentDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(incidentDate))) return json({ error: "Incident date must use YYYY-MM-DD." }, 400);
    if (school && school.length > 160) return json({ error: "School or organisation name is too long." }, 400);
    if (platform && platform.length > 80) return json({ error: "Platform name is too long." }, 400);

    const { data: category, error: categoryError } = await db.from("report_categories").select("id, area")
      .eq("id", categoryId).eq("active", true).maybeSingle();
    if (categoryError || !category || category.area !== area) return json({ error: "That category is not available for this report type." }, 400);

    const trackingCode = randomHex(32);
    const trackingHash = await sha256(trackingCode);
    const referenceCode = "PBP-" + randomHex(8).toUpperCase();
    const { data: report, error } = await db.from("reports").insert({
      reference_code: referenceCode,
      tracking_secret_hash: trackingHash,
      area,
      category_id: categoryId,
      description,
      incident_date: incidentDate,
      school_or_organization: school || null,
      social_platform: platform || null,
      urgency,
      status: "submitted",
    }).select("reference_code, created_at").single();
    if (error) {
      console.error("Report creation failed", error.message);
      return json({ error: "Your report could not be saved. Please try again later." }, 500);
    }

    await db.from("audit_logs").insert({ action: "anonymous_report_submitted", target_type: "report", metadata: { area, urgency } });
    return json({
      message: "Your report was submitted.",
      reference_code: report.reference_code,
      tracking_code: trackingCode,
      created_at: report.created_at,
      warning: "Save your tracking code now. It is shown only once and cannot be recovered.",
    }, 201);
  }

  if (action === "track") {
    if (!await rateLimit(req, "track", 20)) return json({ error: "Too many tracking attempts. Please wait 15 minutes and try again." }, 429);
    const referenceCode = typeof body.reference_code === "string" ? body.reference_code.trim().toUpperCase() : "";
    const trackingCode = typeof body.tracking_code === "string" ? body.tracking_code.trim().toLowerCase() : "";
    if (!/^PBP-[0-9A-F]{16}$/.test(referenceCode) || !/^[0-9a-f]{64}$/.test(trackingCode)) return json({ error: "Enter a valid reference and tracking code." }, 400);
    const { data: report, error } = await db.from("reports").select("id, reference_code, tracking_secret_hash, status, created_at, updated_at")
      .eq("reference_code", referenceCode).maybeSingle();
    if (error || !report) return json({ error: "We could not find a report with those details." }, 404);
    if (!safeEqual(await sha256(trackingCode), report.tracking_secret_hash)) return json({ error: "We could not find a report with those details." }, 404);
    const { data: updates, error: updatesError } = await db.from("report_updates").select("status, public_message, created_at")
      .eq("report_id", report.id).not("public_message", "is", null).order("created_at", { ascending: true });
    if (updatesError) {
      console.error("Report updates lookup failed", updatesError.message);
      return json({ error: "Unable to load report updates." }, 500);
    }
    return json({ reference_code: report.reference_code, status: report.status, submitted_at: report.created_at, last_updated_at: report.updated_at, updates: updates ?? [] });
  }

  if (action === "link_add") {
    if (!await rateLimit(req, "track", 20)) return json({ error: "Too many evidence attempts. Please wait 15 minutes and try again." }, 429);
    const referenceCode = typeof body.reference_code === "string" ? body.reference_code.trim().toUpperCase() : "";
    const trackingCode = typeof body.tracking_code === "string" ? body.tracking_code.trim().toLowerCase() : "";
    const link = typeof body.url === "string" ? body.url.trim() : "";
    const label = typeof body.label === "string" ? body.label.trim().slice(0, 160) : null;
    let parsed: URL;
    try { parsed = new URL(link); } catch { return json({ error: "Enter a valid web link." }, 400); }
    if (parsed.protocol !== "https:" || link.length > 2048) return json({ error: "Only HTTPS links up to 2,048 characters are accepted." }, 400);
    if (!/^PBP-[0-9A-F]{16}$/.test(referenceCode) || !/^[0-9a-f]{64}$/.test(trackingCode)) return json({ error: "Enter valid report credentials." }, 400);
    const { data: report } = await db.from("reports").select("id,tracking_secret_hash").eq("reference_code", referenceCode).maybeSingle();
    if (!report || !safeEqual(await sha256(trackingCode), report.tracking_secret_hash)) return json({ error: "We could not find a report with those details." }, 404);
    const { error } = await db.from("report_evidence_links").insert({ report_id: report.id, url: link, label, review_state: "pending" });
    if (error) return json({ error: "Unable to save evidence link." }, 500);
    await db.from("audit_logs").insert({ action: "reporter_evidence_link_added", target_type: "report", target_id: report.id, metadata: {} });
    return json({ saved: true, review_state: "pending" }, 201);
  }

  if (action === "evidence_prepare") {
    const referenceCode = typeof body.reference_code === "string" ? body.reference_code.trim().toUpperCase() : "";
    const trackingCode = typeof body.tracking_code === "string" ? body.tracking_code.trim().toLowerCase() : "";
    const fileName = typeof body.file_name === "string" ? body.file_name.slice(0, 180) : "evidence";
    const contentType = typeof body.content_type === "string" ? body.content_type.toLowerCase() : "";
    const byteSize = Number(body.byte_size);
    const allowed = new Set(["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime", "application/pdf"]);
    if (!/^PBP-[0-9A-F]{16}$/.test(referenceCode) || !/^[0-9a-f]{64}$/.test(trackingCode)) return json({ error: "Enter a valid report reference and tracking code." }, 400);
    if (!allowed.has(contentType) || !Number.isInteger(byteSize) || byteSize < 1 || byteSize > 100 * 1024 * 1024) return json({ error: "Unsupported evidence type or file size (maximum 100 MB)." }, 400);
    const { data: report } = await db.from("reports").select("id,tracking_secret_hash").eq("reference_code", referenceCode).maybeSingle();
    if (!report || !safeEqual(await sha256(trackingCode), report.tracking_secret_hash)) return json({ error: "We could not find a report with those details." }, 404);
    if (!await rateLimit(req, "evidence_prepare", 5)) return json({ error: "Too many evidence upload attempts. Please wait 15 minutes and try again." }, 429);
    const ext = contentType === "image/jpeg" ? "jpg" : contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : contentType === "video/mp4" ? "mp4" : contentType === "video/quicktime" ? "mov" : "pdf";
    const path = report.id + "/" + randomHex(16) + "." + ext;
    const { data: signed, error: signError } = await db.storage.from("report-evidence").createSignedUploadUrl(path, { upsert: false });
    if (signError || !signed) {
      console.error("Evidence upload signing failed", signError?.message);
      return json({ error: "Unable to prepare evidence upload." }, 500);
    }
    const { error: rowError } = await db.from("report_evidence").insert({ report_id: report.id, object_path: path, original_filename: fileName, content_type: contentType, byte_size: byteSize, upload_state: "pending" });
    if (rowError) return json({ error: "Unable to prepare evidence upload." }, 500);
    return json({ bucket: "report-evidence", path, token: signed.token, signed_url: signed.signedUrl, warning: "Do not upload intimate images or child sexual exploitation material." }, 201);
  }

  if (action === "message_list" || action === "message_send") {
    if (!await rateLimit(req, "track", 20)) return json({ error: "Too many messaging attempts. Please wait 15 minutes and try again." }, 429);
    const referenceCode = typeof body.reference_code === "string" ? body.reference_code.trim().toUpperCase() : "";
    const trackingCode = typeof body.tracking_code === "string" ? body.tracking_code.trim().toLowerCase() : "";
    if (!/^PBP-[0-9A-F]{16}$/.test(referenceCode) || !/^[0-9a-f]{64}$/.test(trackingCode)) return json({ error: "Enter valid report credentials." }, 400);
    const { data: report } = await db.from("reports").select("id,tracking_secret_hash").eq("reference_code", referenceCode).maybeSingle();
    if (!report || !safeEqual(await sha256(trackingCode), report.tracking_secret_hash)) return json({ error: "We could not find a report with those details." }, 404);
    if (action === "message_send") {
      const message = typeof body.message === "string" ? body.message.trim() : "";
      if (!message || message.length > 5000) return json({ error: "Message must be 1–5,000 characters." }, 400);
      const { error } = await db.from("anonymous_messages").insert({ report_id: report.id, sender_kind: "reporter", message });
      if (error) return json({ error: "Unable to send your message." }, 500);
      await db.from("audit_logs").insert({ action: "reporter_message_sent", target_type: "report", target_id: report.id, metadata: {} });
      return json({ sent: true }, 201);
    }
    const { data, error } = await db.from("anonymous_messages").select("sender_kind,message,created_at").eq("report_id", report.id).order("created_at", { ascending: true }).limit(100);
    if (error) return json({ error: "Unable to load messages." }, 500);
    return json({ messages: data ?? [] });
  }

  if (action === "evidence_complete") {
    const referenceCode = typeof body.reference_code === "string" ? body.reference_code.trim().toUpperCase() : "";
    const trackingCode = typeof body.tracking_code === "string" ? body.tracking_code.trim().toLowerCase() : "";
    const path = typeof body.path === "string" ? body.path : "";
    if (!/^PBP-[0-9A-F]{16}$/.test(referenceCode) || !/^[0-9a-f]{64}$/.test(trackingCode) || !/^[0-9a-f-]{36}\/[0-9a-f]{32}\.(jpg|png|webp|mp4|mov|pdf)$/.test(path)) return json({ error: "Invalid evidence completion request." }, 400);
    const { data: report } = await db.from("reports").select("id,tracking_secret_hash").eq("reference_code", referenceCode).maybeSingle();
    if (!report || !safeEqual(await sha256(trackingCode), report.tracking_secret_hash) || !path.startsWith(report.id + "/")) return json({ error: "We could not find a report with those details." }, 404);
    const { data: evidenceRow, error: evidenceError } = await db.from("report_evidence")
      .select("byte_size,content_type,upload_state")
      .eq("report_id", report.id).eq("object_path", path).maybeSingle();
    if (evidenceError) {
      console.error("Evidence record lookup failed", evidenceError.message);
      return json({ error: "Unable to confirm evidence upload." }, 500);
    }
    if (!evidenceRow) return json({ error: "Evidence upload was not found. Please prepare it again." }, 404);
    if (evidenceRow.upload_state === "quarantined") {
      return json({ uploaded: true, review_state: "quarantined", message: "Evidence was already received and is held for moderator safety review." });
    }
    if (evidenceRow.upload_state !== "pending") {
      return json({ error: "This evidence upload can no longer be completed." }, 409);
    }

    const { data: objectInfo, error: objectError } = await db.storage.from("report-evidence").info(path);
    if (objectError || !objectInfo) {
      console.error("Evidence Storage metadata lookup failed", objectError?.message ?? "No object metadata returned");
      return json({ error: "Evidence upload was not found. Please retry the upload." }, 400);
    }
    const actualSize = Number(objectInfo.size);
    const actualType = String(objectInfo.contentType ?? "").toLowerCase();
    if (!evidenceMetadataMatches(evidenceRow.byte_size, evidenceRow.content_type, actualSize, actualType)) {
      const { error: removeError } = await db.storage.from("report-evidence").remove([path]);
      if (removeError) console.error("Mismatched evidence cleanup failed", removeError.message);
      const { error: rejectError } = await db.from("report_evidence").update({ upload_state: "rejected" })
        .eq("report_id", report.id).eq("object_path", path).eq("upload_state", "pending");
      if (rejectError) console.error("Mismatched evidence rejection failed", rejectError.message);
      return json({ error: "Uploaded file did not match its declared type or size." }, 400);
    }

    const { data: updatedEvidence, error: updateError } = await db.from("report_evidence")
      .update({ upload_state: "quarantined" })
      .eq("report_id", report.id).eq("object_path", path).eq("upload_state", "pending")
      .select("object_path").maybeSingle();
    if (updateError) {
      console.error("Evidence completion update failed", updateError.message);
      return json({ error: "Unable to confirm evidence upload." }, 500);
    }
    if (!updatedEvidence) {
      // Another completion request may have won the race. Treat that retry as success,
      // but never overwrite a state changed by a moderator or another workflow.
      const { data: latestEvidence, error: latestError } = await db.from("report_evidence")
        .select("upload_state").eq("report_id", report.id).eq("object_path", path).maybeSingle();
      if (latestError) return json({ error: "Unable to confirm evidence upload." }, 500);
      if (latestEvidence?.upload_state === "quarantined") {
        return json({ uploaded: true, review_state: "quarantined", message: "Evidence was already received and is held for moderator safety review." });
      }
      return json({ error: "This evidence upload has already changed and cannot be completed." }, 409);
    }
    return json({ uploaded: true, review_state: "quarantined", message: "Evidence received and held for moderator safety review." });
  }

  return json({ error: "Unknown action." }, 400);
};

Deno.serve(async (req) => {
  const response = await handler(req);
  const origin = req.headers.get("origin");
  response.headers.delete("Access-Control-Allow-Origin");
  // If the exact-origin allowlist has not yet been configured, use wildcard CORS.
  // This does not grant access: moderator actions still require a verified staff JWT and role.
  if (origin && allowedOrigins.size === 0) response.headers.set("Access-Control-Allow-Origin", "*");
  else if (origin && allowedOrigins.has(origin)) response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Vary", "Origin");
  return response;
});
