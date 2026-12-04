import { safeHttpsUrl } from "./security.js";
import { createClient } from "@supabase/supabase-js";
import { createLatestRequestGate, createSingleFlightAction } from "./single-flight.js";
import { filterReports, summarizeReports } from "./report-view-model.js";

const SUPABASE_URL = "https://pimkmtudpdqunflyfrac.supabase.co";
const SUPABASE_KEY = "sb_publishable_akqxl8cDFy_-kN74bkhN1A_sqfZtVyT";
const MODERATOR_API = `${SUPABASE_URL}/functions/v1/moderator-api`;
const STATUS_OPTIONS = ["submitted", "under_review", "action_required", "resolved", "closed"];
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const byId = (id) => document.getElementById(id);
let reportsCache = [];
let selectedReportId = null;
let activeQuickView = "all";
let authGeneration = 0;
let activeUserId = null;
let activeModeratorRole = null;
let reportLimitReached = false;
const listRequests = createLatestRequestGate();
const detailRequests = createLatestRequestGate();

function makeElement(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined && text !== null) element.textContent = String(text);
  if (className) element.className = className;
  return element;
}

function clearErrors() {
  byId("loginError").textContent = "";
  byId("appError").textContent = "";
  byId("appError").classList.add("hidden");
}

function showError(error) {
  const message = error?.message || "Something went wrong. Please try again.";
  const appVisible = !byId("app").classList.contains("hidden");
  const target = appVisible ? byId("appError") : byId("loginError");
  target.textContent = message;
  target.classList.remove("hidden");
}

async function runSafely(operation) {
  clearErrors();
  try {
    await operation();
  } catch (error) {
    showError(error);
  }
}

async function call(body) {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const session = data?.session;
  if (!session?.access_token) throw new Error("Your session has expired. Please sign in again.");

  const response = await fetch(MODERATOR_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(body),
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }
  if (!response.ok) throw new Error(result.error || "Request failed.");
  return result;
}

function statusLabel(value) {
  const labels = { submitted: "New report", under_review: "Under review", action_required: "Action needed", resolved: "Resolved", closed: "Closed" };
  return labels[value] || String(value || "Unknown").replaceAll("_", " ");
}

function urgencyLabel(value) {
  return ({ urgent: "Urgent", high: "High priority", normal: "Normal" })[value] || String(value || "Unrated");
}

function formattedDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

function formattedBytes(value) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return "Size unavailable";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function urgencyClass(urgency) {
  if (urgency === "urgent") return "urgent";
  if (urgency === "high") return "high";
  return "";
}

function addButton(parent, label, onClick, className = "") {
  const button = makeElement("button", label, className);
  button.type = "button";
  button.addEventListener("click", () => runSafely(onClick));
  parent.append(button);
  return button;
}

function addGuardedButton(parent, label, onClick, className = "") {
  let button;
  const runOnce = createSingleFlightAction(async () => {
    button.disabled = true;
    try {
      await onClick();
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  });
  button = addButton(parent, label, runOnce, className);
  return button;
}

function resetDetailPanel() {
  const title = makeElement("h2", "Select a report");
  title.id = "detailTitle";
  byId("detail").replaceChildren(
    title,
    makeElement("p", "Choose a case to review.", "muted"),
  );
}

function clearCaseData() {
  selectedReportId = null;
  reportsCache = [];
  updateDashboardStats([]);
  byId("caseList").replaceChildren();
  resetDetailPanel();
}

function updateCaseSelection() {
  const selectedId = selectedReportId == null ? null : String(selectedReportId);
  for (const button of byId("caseList").querySelectorAll("button.case")) {
    const isSelected = selectedId !== null && button.dataset.reportId === selectedId;
    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  }
}

function addSection(parent, title, content) {
  const section = document.createElement("section");
  section.append(makeElement("h3", title), content);
  parent.append(section);
  return section;
}

function addLabeledControl(parent, labelText, control, id) {
  const label = makeElement("label", labelText);
  label.htmlFor = id;
  control.id = id;
  control.classList.add("field");
  parent.append(label, control);
}


async function copyText(value) {
  const text = String(value || "").trim();
  if (!text) throw new Error("Nothing to copy.");
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = makeElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Clipboard access is unavailable in this browser.");
}

function appendSafeLink(parent, value, label) {
  const href = safeHttpsUrl(value);
  if (!href) {
    parent.append(makeElement("span", " Secure HTTPS link unavailable.", "muted"));
    return;
  }
  const anchor = makeElement("a", label);
  anchor.href = href;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  parent.append(anchor);
}

function makeDecisionButtons(parent, decisions, action) {
  for (const [decision, label] of decisions) {
    const button = addGuardedButton(parent, label, () => action(decision), "alt");
    button.style.marginLeft = "8px";
  }
}

function updateDashboardStats(reports) {
  const summary = summarizeReports(reports);
  byId("statTotal").textContent = String(summary.total);
  byId("statSubmitted").textContent = String(summary.submitted);
  byId("statReview").textContent = String(summary.underReview);
  byId("statPriority").textContent = String(summary.highPriority);
}

function renderCaseList() {
  const caseList = byId("caseList");
  const query = byId("search").value.trim().toLowerCase();
  const searched = filterReports(reportsCache, query);
  const filtered = searched.filter((report) => {
    if (activeQuickView === "needs") return ["submitted", "action_required"].includes(report.status);
    if (activeQuickView === "priority") return ["urgent", "high"].includes(report.urgency);
    if (activeQuickView === "resolved") return ["resolved", "closed"].includes(report.status);
    return true;
  });
  caseList.replaceChildren();
  byId("caseCount").textContent = `${filtered.length} ${filtered.length === 1 ? "report" : "reports"}${reportLimitReached ? " · showing latest 100" : ""}`;
  for (const quickButton of document.querySelectorAll("[data-quick-view]")) {
    const active = quickButton.dataset.quickView === activeQuickView;
    quickButton.classList.toggle("selected", active);
    quickButton.setAttribute("aria-pressed", String(active));
  }

  if (!filtered.length) {
    const empty = makeElement("div", undefined, "empty-state");
    const title = makeElement("strong", query || activeQuickView !== "all" ? "No matching reports" : "You're all caught up");
    const description = makeElement("p", query || activeQuickView !== "all" ? "Try another search or choose a different view." : "There are no reports in this list right now.");
    empty.append(title, description);
    if (query || activeQuickView !== "all" || byId("filter").value) {
      addButton(empty, "Clear search and filters", async () => {
        byId("search").value = "";
        byId("filter").value = "";
        activeQuickView = "all";
        await refresh();
      }, "button button-secondary");
    }
    caseList.append(empty);
    return;
  }

  for (const report of filtered) {
    const button = makeElement("button", undefined, "case");
    button.type = "button";
    button.dataset.reportId = String(report.id);
    const isSelected = selectedReportId != null && String(selectedReportId) === String(report.id);
    if (isSelected) button.classList.add("active");
    button.setAttribute("aria-pressed", String(isSelected));

    const row = makeElement("div", undefined, "row");
    const reference = makeElement("b", report.reference_code || "Unknown reference");
    const urgency = makeElement("span", urgencyLabel(report.urgency), "pill");
    const urgencyStyle = urgencyClass(report.urgency);
    if (urgencyStyle) urgency.classList.add(urgencyStyle);
    row.append(reference, urgency);

    const category = report.report_categories?.label || report.area || "Uncategorised";
    const summary = makeElement("p", `${category} · ${statusLabel(report.status)}`);
    const created = makeElement("small", formattedDate(report.created_at));
    const preview = makeElement("p", String(report.description || "").slice(0, 130), "muted case-preview");
    button.append(row, summary, created, preview);
    button.addEventListener("click", () => runSafely(() => openReport(report.id)));
    caseList.append(button);
  }
  updateCaseSelection();
}

async function refresh() {
  const requestId = listRequests.begin();
  const requestAuthGeneration = authGeneration;
  let result;
  try {
    result = await call({
      action: "list",
      status: byId("filter").value || undefined,
    });
  } catch (error) {
    if (!listRequests.isCurrent(requestId) || requestAuthGeneration !== authGeneration) return;
    throw error;
  }
  if (!listRequests.isCurrent(requestId) || requestAuthGeneration !== authGeneration) return;

  reportsCache = result.reports || [];
  reportLimitReached = reportsCache.length >= 100;
  updateDashboardStats(reportsCache);
  renderCaseList();
}

function renderEvidence(evidenceItems, links, reportId, canReviewEvidence) {
  const evidenceList = document.createElement("div");
  const files = evidenceItems || [];
  const evidenceLinks = links || [];

  if (!files.length && !evidenceLinks.length) {
    evidenceList.append(makeElement("p", "No evidence has been attached to this report.", "muted"));
  }

  for (const evidence of files) {
    const item = makeElement(
      "div",
      undefined,
      "evidence-item",
    );
    item.append(makeElement(
      "p",
      `${evidence.original_filename || "Evidence"} · ${evidence.content_type || "unknown type"} · ${formattedBytes(evidence.byte_size)}`,
    ));
    item.append(makeElement(
      "small",
      `Upload status: ${statusLabel(evidence.upload_state)} · Added ${formattedDate(evidence.created_at)}`,
      "muted",
    ));

    if (evidence.upload_state === "pending") {
      item.append(makeElement("span", " Upload not finalized yet. The reporter may need to retry the upload.", "muted"));
    }
    if (evidence.upload_state === "quarantined") {
      item.append(makeElement("span", " Held for safeguarding review. Image previews stay disabled until the evidence is approved.", "muted"));
    }
    const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (evidence.upload_state === "approved" && imageTypes.has(String(evidence.content_type || "").toLowerCase()) && evidence.download_url) {
      const previewUrl = safeHttpsUrl(evidence.download_url);
      if (previewUrl) {
        const preview = document.createElement("img");
        preview.className = "evidence-preview";
        preview.src = previewUrl;
        preview.alt = `Approved evidence preview: ${evidence.original_filename || "image"}`;
        preview.loading = "lazy";
        preview.decoding = "async";
        preview.referrerPolicy = "no-referrer";
        preview.addEventListener("error", () => {
          preview.replaceWith(makeElement("span", "Preview link expired or unavailable. Refresh this report to request a new secure link.", "muted"));
        }, { once: true });
        item.append(preview);
      }
    }
    if (evidence.download_url) appendSafeLink(item, evidence.download_url, " Open approved evidence");
    if (evidence.quarantine_url) appendSafeLink(item, evidence.quarantine_url, " Download for controlled safety scan");

    if (evidence.upload_state === "quarantined") {
      if (canReviewEvidence) {
        makeDecisionButtons(
          item,
          [["approve", "Approve evidence"], ["reject", "Reject evidence"]],
          async (decision) => {
            const prompt = decision === "approve"
              ? "Approve this evidence for normal moderator viewing? Only approve after the safeguarding review is complete."
              : "Reject this evidence? It will remain unavailable to the moderation team.";
            if (!window.confirm(prompt)) return;
            await call({ action: "evidence_review", report_id: reportId, evidence_id: evidence.id, decision });
            await openReport(reportId);
          },
        );
      } else {
        item.append(makeElement("p", "A safeguarding lead or administrator must review this quarantined file.", "muted"));
      }
    }
    evidenceList.append(item);
  }

  for (const link of evidenceLinks) {
    const item = document.createElement("p");
    item.textContent = `${link.label || "Evidence link"} · ${link.review_state || "unknown state"} · ${link.url || ""}`;

    if (link.review_state === "approved") appendSafeLink(item, link.url, " Open approved link");
    if (link.review_state === "pending") {
      if (canReviewEvidence) {
        makeDecisionButtons(
          item,
          [["approve", "Approve link"], ["reject", "Reject link"]],
          async (decision) => {
            if (!window.confirm(decision === "approve" ? "Approve this evidence link?" : "Reject this evidence link?")) return;
            await call({ action: "link_review", report_id: reportId, link_id: link.id, decision });
            await openReport(reportId);
          },
        );
      } else {
        item.append(makeElement("span", " Link review is reserved for a safeguarding lead or administrator.", "muted"));
      }
    }
    evidenceList.append(item);
  }

  return evidenceList;
}

function renderMessages(messages) {
  const list = document.createElement("div");
  for (const message of messages || []) {
    const sender = String(message.sender_kind || "reporter");
    const bubble = makeElement("div", undefined, "bubble");
    if (sender === "moderator") bubble.classList.add("moderator");
    bubble.append(
      makeElement("small", `${sender} · ${formattedDate(message.created_at)}`),
      makeElement("p", message.message || ""),
    );
    list.append(bubble);
  }
  return list;
}

function renderHistory(updates) {
  const list = document.createElement("div");
  for (const update of updates || []) {
    const summary = statusLabel(update.status || "Update");
    const publicMessage = update.public_message || "";
    const internalNote = update.internal_note ? ` · Internal: ${update.internal_note}` : "";
    list.append(makeElement("p", `${summary} · ${publicMessage}${internalNote}`));
  }
  return list;
}

async function openReport(reportId) {
  selectedReportId = reportId;
  updateCaseSelection();
  const requestId = detailRequests.begin();
  const requestAuthGeneration = authGeneration;
  let detail;
  try {
    detail = await call({ action: "detail", report_id: reportId });
  } catch (error) {
    if (!detailRequests.isCurrent(requestId) || requestAuthGeneration !== authGeneration || selectedReportId !== reportId) return;
    throw error;
  }
  if (!detailRequests.isCurrent(requestId) || requestAuthGeneration !== authGeneration || selectedReportId !== reportId) return;

  const report = detail.report || {};
  const panel = byId("detail");
  panel.replaceChildren();

  const headingRow = makeElement("div", undefined, "row");
  const reportTitle = makeElement("h2", report.reference_code || "Report details");
  reportTitle.id = "detailTitle";
  headingRow.append(reportTitle);
  addButton(headingRow, "Copy reference", () => copyText(report.reference_code), "alt");
  const urgency = makeElement("span", urgencyLabel(report.urgency), "pill");
  const urgencyStyle = urgencyClass(report.urgency);
  if (urgencyStyle) urgency.classList.add(urgencyStyle);
  headingRow.append(urgency);
  panel.append(headingRow, makeElement("p", `${report.area || "Unknown area"} · Submitted ${formattedDate(report.created_at)}`, "muted"));

  const context = document.createElement("dl");
  context.className = "report-context";
  const contextItems = [
    ["Incident date", report.incident_date ? formattedDate(report.incident_date) : "Not provided"],
    ["School / organisation", report.school_or_organization || "Not provided"],
    ["Social platform", report.social_platform || "Not provided"],
  ];
  for (const [label, value] of contextItems) {
    const term = makeElement("dt", label);
    const description = makeElement("dd", value);
    context.append(term, description);
  }
  addSection(panel, "Report information", context);
  addSection(panel, "Incident description", makeElement("div", report.description || "No description provided.", "desc"));
  addSection(panel, "Evidence", renderEvidence(detail.evidence, detail.links, reportId, ["safeguarding_lead", "administrator"].includes(activeModeratorRole)));

  const status = document.createElement("select");
  for (const value of STATUS_OPTIONS) {
    const option = makeElement("option", statusLabel(value));
    option.value = value;
    option.selected = value === report.status;
    status.append(option);
  }
  const publicMessage = document.createElement("textarea");
  const internalNote = document.createElement("textarea");
  addLabeledControl(panel, "Case status", status, "status");
  publicMessage.placeholder = "Write a short update the reporter can see.";
  internalNote.placeholder = "For moderators only. Never shown to the reporter.";
  addLabeledControl(panel, "Message to the reporter (optional)", publicMessage, "pub");
  addLabeledControl(panel, "Private moderator note (optional)", internalNote, "note");
  addGuardedButton(panel, "Save update", async () => {
    await call({
      action: "update",
      report_id: reportId,
      status: status.value,
      public_message: publicMessage.value,
      internal_note: internalNote.value,
    });
    await openReport(reportId);
    await refresh();
  }, "button");

  addSection(panel, "Private conversation with reporter", renderMessages(detail.messages));
  const reply = document.createElement("textarea");
  reply.placeholder = "Reply privately to the reporter";
  addLabeledControl(panel, "Your private reply", reply, "reply");
  addGuardedButton(panel, "Send reply", async () => {
    const message = reply.value.trim();
    if (!message) throw new Error("Enter a reply before sending.");
    await call({ action: "message_send", report_id: reportId, message });
    await openReport(reportId);
  });

  addSection(panel, "Case history", renderHistory(detail.updates));
}

async function sync() {
  const requestAuthGeneration = authGeneration;
  const { data, error } = await supabase.auth.getSession();
  if (requestAuthGeneration !== authGeneration) return;
  if (error) throw error;
  const session = data?.session;
  const userId = session?.user?.id ?? null;
  if (userId !== activeUserId) {
    activeUserId = userId;
    listRequests.invalidate();
    detailRequests.invalidate();
    clearCaseData();
  }
  byId("login").classList.toggle("hidden", Boolean(session));
  byId("app").classList.toggle("hidden", !session);
  byId("logout").classList.toggle("hidden", !session);

  if (session) {
    try {
      const identity = await call({ action: "me" });
      const moderator = identity.moderator || {};
      activeModeratorRole = moderator.role || null;
      byId("moderatorIdentity").textContent = [moderator.name, moderator.role?.replaceAll("_", " ")].filter(Boolean).join(" · ");
      const roleNotice = byId("roleNotice");
      roleNotice.textContent = activeModeratorRole === "reviewer"
        ? "Reviewer access: urgent reports and evidence approval are restricted. Escalate safeguarding concerns to a safeguarding lead."
        : activeModeratorRole === "safeguarding_lead" || activeModeratorRole === "administrator"
          ? "Safeguarding access: review quarantined evidence carefully. Only approve files after the required safety checks."
          : "Staff access is active. Handle report details and private messages as confidential information.";
      roleNotice.classList.remove("hidden");
    } catch (error) {
      if (requestAuthGeneration !== authGeneration) return;
      throw error;
    }
    if (requestAuthGeneration !== authGeneration) return;
    await refresh();
  } else {
    activeModeratorRole = null;
    reportLimitReached = false;
    byId("roleNotice").classList.add("hidden");
    byId("moderatorIdentity").textContent = "";
    listRequests.invalidate();
    detailRequests.invalidate();
    clearCaseData();
  }
}

byId("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = byId("loginForm").querySelector("button[type=submit]");
  clearErrors();
  button.disabled = true;
  button.textContent = "Signing in…";
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: byId("email").value.trim(),
      password: byId("password").value,
    });
    if (error) throw error;
    if (!data?.session) throw new Error("Sign-in did not return a session. Please try again.");
    await sync();
  } catch (error) {
    showError(error);
  } finally {
    button.disabled = false;
    button.textContent = "Sign in securely";
  }
});

byId("logout").addEventListener("click", () => runSafely(async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  await sync();
}));
byId("refresh").addEventListener("click", () => runSafely(refresh));
byId("filter").addEventListener("change", () => runSafely(refresh));
byId("search").addEventListener("input", renderCaseList);
for (const quickButton of document.querySelectorAll("[data-quick-view]")) {
  quickButton.addEventListener("click", () => {
    activeQuickView = quickButton.dataset.quickView;
    renderCaseList();
  });
}
supabase.auth.onAuthStateChange((_event, session) => {
  authGeneration += 1;
  listRequests.invalidate();
  detailRequests.invalidate();
  const userId = session?.user?.id ?? null;
  const identityChanged = userId !== activeUserId;
  activeUserId = userId;
  if (!session || identityChanged) {
    clearCaseData();
  }
  setTimeout(() => runSafely(sync), 0);
});
runSafely(sync);
