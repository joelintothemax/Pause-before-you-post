import { safeHttpsUrl } from "./security.js";
import { createExclusiveAction } from "./async-action.js";
import { labelPanelWithHeading } from "./accessibility.js";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://pimkmtudpdqunflyfrac.supabase.co";
const SUPABASE_KEY = "sb_publishable_akqxl8cDFy_-kN74bkhN1A_sqfZtVyT";
const MODERATOR_API = `${SUPABASE_URL}/functions/v1/moderator-api`;
const STATUS_OPTIONS = ["submitted", "under_review", "action_required", "resolved", "closed"];
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const byId = (id) => document.getElementById(id);
let selectedReportId = null;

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

function formattedDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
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

function addExclusiveButton(parent, label, busyLabel, onClick) {
  const button = makeElement("button", label);
  button.type = "button";
  const run = createExclusiveAction(onClick, (busy) => {
    button.disabled = busy;
    button.textContent = busy ? busyLabel : label;
  });
  button.addEventListener("click", () => runSafely(run));
  parent.append(button);
  return button;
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
    const button = makeElement("button", label, "alt");
    button.type = "button";
    button.style.marginLeft = "8px";
    button.addEventListener("click", () => runSafely(() => action(decision)));
    parent.append(button);
  }
}

async function refresh() {
  const result = await call({
    action: "list",
    status: byId("filter").value || undefined,
  });
  const caseList = byId("caseList");
  caseList.replaceChildren();

  for (const report of result.reports || []) {
    const button = makeElement("button", undefined, "case");
    button.type = "button";
    if (selectedReportId === report.id) button.classList.add("active");

    const row = makeElement("div", undefined, "row");
    const reference = makeElement("b", report.reference_code || "Unknown reference");
    const urgency = makeElement("span", report.urgency || "unknown", "pill");
    const urgencyStyle = urgencyClass(report.urgency);
    if (urgencyStyle) urgency.classList.add(urgencyStyle);
    row.append(reference, urgency);

    const category = report.report_categories?.label || report.area || "Uncategorised";
    const summary = makeElement("p", `${category} · ${report.status || "unknown"}`);
    const created = makeElement("small", formattedDate(report.created_at));
    const preview = makeElement("p", String(report.description || "").slice(0, 130), "muted");
    button.append(row, summary, created, preview);
    button.addEventListener("click", () => runSafely(() => openReport(report.id)));
    caseList.append(button);
  }
}

function renderEvidence(evidenceItems, links, reportId) {
  const evidenceList = document.createElement("div");

  for (const evidence of evidenceItems || []) {
    const item = makeElement(
      "p",
      `${evidence.original_filename || "Evidence"} · ${evidence.content_type || "unknown type"} · ${evidence.upload_state || "unknown state"}`,
    );

    if (evidence.download_url) appendSafeLink(item, evidence.download_url, " Open approved evidence");
    if (evidence.quarantine_url) appendSafeLink(item, evidence.quarantine_url, " Download for controlled safety scan");

    if (evidence.upload_state === "quarantined") {
      makeDecisionButtons(
        item,
        [["approve", "Approve evidence"], ["reject", "Reject evidence"]],
        async (decision) => {
          await call({ action: "evidence_review", report_id: reportId, evidence_id: evidence.id, decision });
          await openReport(reportId);
        },
      );
    }
    evidenceList.append(item);
  }

  for (const link of links || []) {
    const item = document.createElement("p");
    item.textContent = `${link.label || "Evidence link"} · ${link.review_state || "unknown state"} · ${link.url || ""}`;

    if (link.review_state === "approved") appendSafeLink(item, link.url, " Open approved link");
    if (link.review_state === "pending") {
      makeDecisionButtons(
        item,
        [["approve", "Approve link"], ["reject", "Reject link"]],
        async (decision) => {
          await call({ action: "link_review", report_id: reportId, link_id: link.id, decision });
          await openReport(reportId);
        },
      );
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
    const summary = update.status || "Update";
    const publicMessage = update.public_message || "";
    const internalNote = update.internal_note ? ` · Internal: ${update.internal_note}` : "";
    list.append(makeElement("p", `${summary} · ${publicMessage}${internalNote}`));
  }
  return list;
}

async function openReport(reportId) {
  selectedReportId = reportId;
  const detail = await call({ action: "detail", report_id: reportId });
  const report = detail.report || {};
  const panel = byId("detail");
  panel.replaceChildren();

  const headingRow = makeElement("div", undefined, "row");
  const reportHeading = labelPanelWithHeading(panel, makeElement("h2", report.reference_code || "Report details"));
  headingRow.append(reportHeading);
  const urgency = makeElement("span", report.urgency || "unknown", "pill");
  const urgencyStyle = urgencyClass(report.urgency);
  if (urgencyStyle) urgency.classList.add(urgencyStyle);
  headingRow.append(urgency);
  panel.append(headingRow, makeElement("p", `${report.area || "Unknown area"} · ${formattedDate(report.created_at)}`, "muted"));

  addSection(panel, "Incident description", makeElement("div", report.description || "", "desc"));
  addSection(panel, "Evidence", renderEvidence(detail.evidence, detail.links, reportId));

  const status = document.createElement("select");
  for (const value of STATUS_OPTIONS) {
    const option = makeElement("option", value);
    option.value = value;
    option.selected = value === report.status;
    status.append(option);
  }
  const publicMessage = document.createElement("textarea");
  const internalNote = document.createElement("textarea");
  addLabeledControl(panel, "Status", status, "status");
  addLabeledControl(panel, "Public update to reporter", publicMessage, "pub");
  addLabeledControl(panel, "Internal moderator note", internalNote, "note");
  addButton(panel, "Save update", async () => {
    await call({
      action: "update",
      report_id: reportId,
      status: status.value,
      public_message: publicMessage.value,
      internal_note: internalNote.value,
    });
    await openReport(reportId);
    await refresh();
  });

  addSection(panel, "Anonymous messages", renderMessages(detail.messages));
  const reply = document.createElement("textarea");
  reply.placeholder = "Reply privately to the reporter";
  addLabeledControl(panel, "Private reply", reply, "reply");
  addExclusiveButton(panel, "Send reply", "Sending…", async () => {
    if (!reply.value.trim()) throw new Error("Enter a reply before sending.");
    await call({ action: "message_send", report_id: reportId, message: reply.value.trim() });
    await openReport(reportId);
  });

  addSection(panel, "Case history", renderHistory(detail.updates));
}

async function sync() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const session = data?.session;
  byId("login").classList.toggle("hidden", Boolean(session));
  byId("app").classList.toggle("hidden", !session);
  byId("logout").classList.toggle("hidden", !session);

  if (session) {
    await call({ action: "me" });
    await refresh();
  } else {
    selectedReportId = null;
    byId("caseList").replaceChildren();
    const detailPanel = byId("detail");
    detailPanel.replaceChildren();
    detailPanel.append(
      labelPanelWithHeading(detailPanel, makeElement("h2", "Select a report")),
      makeElement("p", "Choose a case to review.", "muted"),
    );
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
supabase.auth.onAuthStateChange(() => setTimeout(() => runSafely(sync), 0));
runSafely(sync);
