import { createClient } from "npm:@supabase/supabase-js@2.49.8";

const url = Deno.env.get("SUPABASE_URL")!;
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const allowedOrigins = new Set(
  (Deno.env.get("PBP_ALLOWED_ORIGINS") ?? "").split(",").map((origin) => origin.trim()).filter(Boolean),
);

const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: corsHeaders });

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 30000) return reply({ error: "Request too large" }, 413);
    body = JSON.parse(raw);
    if (!body || Array.isArray(body) || typeof body !== "object") throw new Error("invalid JSON");
  } catch {
    return reply({ error: "Invalid JSON" }, 400);
  }

  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return reply({ error: "Sign in required" }, 401);
  const { data: { user }, error: userError } = await db.auth.getUser(token);
  if (userError || !user) return reply({ error: "Invalid session" }, 401);

  const { data: staff, error: staffError } = await db.from("moderators")
    .select("user_id,display_name,role,active").eq("user_id", user.id).maybeSingle();
  if (staffError || !staff || !staff.active) return reply({ error: "Moderator access is not enabled for this account" }, 403);

  const action = body.action;
  if (action === "me") return reply({ moderator: { id: staff.user_id, name: staff.display_name, role: staff.role } });

  if (action === "list") {
    const status = typeof body.status === "string" ? body.status : "";
    let query = db.from("reports").select("id,reference_code,area,category_id,description,urgency,status,incident_date,school_or_organization,social_platform,created_at,updated_at,report_categories(label)")
      .order("created_at", { ascending: false }).limit(100);
    if (status) query = query.eq("status", status);
    if (staff.role === "reviewer") query = query.neq("urgency", "urgent");
    const { data, error } = await query;
    if (error) return reply({ error: "Unable to load reports" }, 500);
    return reply({ reports: data ?? [] });
  }

  const reportId = typeof body.report_id === "string" ? body.report_id : "";
  if (!reportId) return reply({ error: "Report id required" }, 400);

  // Never select or return tracking_secret_hash to the dashboard.
  const { data: report, error: reportError } = await db.from("reports")
    .select("id,reference_code,area,category_id,description,incident_date,school_or_organization,social_platform,urgency,status,created_at,updated_at")
    .eq("id", reportId).maybeSingle();
  if (reportError || !report) return reply({ error: "Report not found" }, 404);
  if (staff.role === "reviewer" && report.urgency === "urgent") return reply({ error: "This case is restricted to safeguarding leads" }, 403);

  if (action === "evidence_review") {
    if (staff.role !== "safeguarding_lead" && staff.role !== "administrator") return reply({ error: "Only safeguarding leads or administrators may approve or reject evidence" }, 403);
    const evidenceId = typeof body.evidence_id === "string" ? body.evidence_id : "";
    const decision = body.decision === "approve" ? "approved" : body.decision === "reject" ? "rejected" : "";
    if (!evidenceId || !decision) return reply({ error: "Evidence id and valid decision required" }, 400);
    const { data: ev, error: evError } = await db.from("report_evidence").select("id,object_path,upload_state")
      .eq("id", evidenceId).eq("report_id", reportId).maybeSingle();
    if (evError || !ev || ev.upload_state !== "quarantined") return reply({ error: "Quarantined evidence not found" }, 404);
    const { error: updateError } = await db.from("report_evidence").update({ upload_state: decision }).eq("id", evidenceId);
    if (updateError) return reply({ error: "Unable to review evidence" }, 500);
    await db.from("audit_logs").insert({ actor_user_id: user.id, action: "evidence_" + decision, target_type: "report", target_id: reportId, metadata: { evidence_id: evidenceId } });
    return reply({ reviewed: true, state: decision });
  }

  if (action === "detail") {
    const [ev, updates, msg, links] = await Promise.all([
      db.from("report_evidence").select("id,object_path,original_filename,content_type,byte_size,upload_state,created_at").eq("report_id", reportId).order("created_at"),
      db.from("report_updates").select("status,public_message,internal_note,created_at").eq("report_id", reportId).order("created_at"),
      db.from("anonymous_messages").select("sender_kind,message,created_at").eq("report_id", reportId).order("created_at").limit(100),
      db.from("report_evidence_links").select("id,url,label,review_state,created_at").eq("report_id", reportId).order("created_at"),
    ]);
    if (ev.error || updates.error || msg.error || links.error) return reply({ error: "Unable to load report details" }, 500);
    const evidence = await Promise.all((ev.data ?? []).map(async (item: { id: string; object_path: string; original_filename: string | null; content_type: string; byte_size: number; upload_state: string; created_at: string }) => {
      if (item.upload_state === "approved") {
        // Keep the signed URL long enough for a moderator to review the case,
        // while keeping the private bucket inaccessible without staff auth.
        const { data, error } = await db.storage.from("report-evidence").createSignedUrl(item.object_path, 600);
        if (error) console.error("Approved evidence URL signing failed", error.message);
        return { ...item, download_url: data?.signedUrl ?? null, quarantine_url: null };
      }
      if (item.upload_state === "quarantined" && (staff.role === "safeguarding_lead" || staff.role === "administrator")) {
        // Quarantined evidence is available only as a controlled download to
        // safeguarding leads/admins; never expose it as an inline preview.
        const { data, error } = await db.storage.from("report-evidence").createSignedUrl(item.object_path, 600, { download: true });
        if (error) console.error("Quarantined evidence URL signing failed", error.message);
        return { ...item, download_url: null, quarantine_url: data?.signedUrl ?? null };
      }
      return { ...item, download_url: null, quarantine_url: null };
    }));
    return reply({ report, evidence, links: links.data ?? [], updates: updates.data ?? [], messages: msg.data ?? [] });
  }

  if (action === "update") {
    const status = typeof body.status === "string" ? body.status : report.status;
    const allowed = ["submitted", "under_review", "action_required", "resolved", "closed"];
    if (!allowed.includes(status)) return reply({ error: "Invalid status" }, 400);
    const publicMessage = typeof body.public_message === "string" ? body.public_message.trim() : "";
    const internalNote = typeof body.internal_note === "string" ? body.internal_note.trim() : "";
    if (publicMessage.length > 2000 || internalNote.length > 5000) return reply({ error: "Update text is too long" }, 400);
    const { error } = await db.from("reports").update({ status, updated_at: new Date().toISOString() }).eq("id", reportId);
    if (error) return reply({ error: "Unable to update report" }, 500);
    if (publicMessage || internalNote || status !== report.status) {
      const { error: insertError } = await db.from("report_updates").insert({ report_id: reportId, status, public_message: publicMessage || null, internal_note: internalNote || null, created_by: user.id });
      if (insertError) return reply({ error: "Status saved but update note could not be saved" }, 500);
    }
    await db.from("audit_logs").insert({ actor_user_id: user.id, action: "moderator_report_updated", target_type: "report", target_id: reportId, metadata: { status } });
    return reply({ updated: true, status });
  }

  if (action === "link_review") {
    if (staff.role !== "safeguarding_lead" && staff.role !== "administrator") return reply({ error: "Only safeguarding leads or administrators may review evidence links" }, 403);
    const linkId = typeof body.link_id === "string" ? body.link_id : "";
    const decision = body.decision === "approve" ? "approved" : body.decision === "reject" ? "rejected" : "";
    if (!linkId || !decision) return reply({ error: "Link id and valid decision required" }, 400);
    const { data: link, error: linkError } = await db.from("report_evidence_links").select("id,review_state")
      .eq("id", linkId).eq("report_id", reportId).maybeSingle();
    if (linkError || !link || link.review_state !== "pending") return reply({ error: "Pending evidence link not found" }, 404);
    const { error: updateError } = await db.from("report_evidence_links").update({ review_state: decision }).eq("id", linkId);
    if (updateError) return reply({ error: "Unable to review link" }, 500);
    await db.from("audit_logs").insert({ actor_user_id: user.id, action: "evidence_link_" + decision, target_type: "report", target_id: reportId, metadata: { link_id: linkId } });
    return reply({ reviewed: true, state: decision });
  }

  if (action === "message_send") {
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 5000) return reply({ error: "Message must be 1–5,000 characters" }, 400);
    const { error } = await db.from("anonymous_messages").insert({ report_id: reportId, sender_kind: "moderator", message, created_by: user.id });
    if (error) return reply({ error: "Unable to send message" }, 500);
    await db.from("audit_logs").insert({ actor_user_id: user.id, action: "moderator_message_sent", target_type: "report", target_id: reportId, metadata: {} });
    return reply({ sent: true }, 201);
  }

  return reply({ error: "Unknown action" }, 400);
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
