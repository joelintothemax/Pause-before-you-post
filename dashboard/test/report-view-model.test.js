import test from "node:test";
import assert from "node:assert/strict";
import { filterReports, summarizeReports } from "../src/report-view-model.js";

const reports = [
  { reference_code: "PBP-101", status: "submitted", urgency: "urgent", area: "Ibadan", description: "Threatening messages", report_categories: { label: "Cyberbullying" } },
  { reference_code: "PBP-102", status: "under_review", urgency: "high", area: "Lagos", description: "Repeated harassment", report_categories: { label: "Harassment" } },
  { reference_code: "PBP-103", status: "resolved", urgency: "normal", area: "Abuja", description: "Impersonation", report_categories: { label: "Impersonation" } },
];

test("summarizes report counts and high-priority cases", () => {
  assert.deepEqual(summarizeReports(reports), {
    total: 3,
    submitted: 1,
    underReview: 1,
    highPriority: 2,
  });
});

test("filters reports by reference, category, description, area, and status", () => {
  assert.deepEqual(filterReports(reports, "pbp-102"), [reports[1]]);
  assert.deepEqual(filterReports(reports, "CYBERBULLYING"), [reports[0]]);
  assert.deepEqual(filterReports(reports, "lagos"), [reports[1]]);
  assert.deepEqual(filterReports(reports, "resolved"), [reports[2]]);
});

test("returns all reports for an empty search and handles missing fields", () => {
  assert.deepEqual(filterReports(reports, "  "), reports);
  assert.deepEqual(filterReports([{ reference_code: "PBP-104" }], "pbp-104"), [{ reference_code: "PBP-104" }]);
});
