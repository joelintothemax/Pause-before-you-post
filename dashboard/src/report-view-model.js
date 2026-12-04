export function summarizeReports(reports = []) {
  return {
    total: reports.length,
    submitted: reports.filter((report) => report.status === "submitted").length,
    underReview: reports.filter((report) => report.status === "under_review").length,
    highPriority: reports.filter((report) => ["urgent", "high"].includes(report.urgency)).length,
  };
}

export function filterReports(reports = [], query = "") {
  const normalized = String(query).trim().toLowerCase();
  if (!normalized) return [...reports];

  return reports.filter((report) => {
    const searchable = [
      report.reference_code,
      report.description,
      report.area,
      report.report_categories?.label,
      report.status,
    ].filter(Boolean).join(" ").toLowerCase();
    return searchable.includes(normalized);
  });
}
