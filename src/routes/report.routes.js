const path = require("path");
const express = require("express");
const { dirs } = require("../config");
const { requireAuth } = require("../middleware/auth");
const { findReportById, getReportsByPatient } = require("../lib/store");
const {
  normalizeReportStatus,
  normalizeLabSection,
  normalizePriority,
} = require("../utils/validators");

const router = express.Router();
router.use(requireAuth);

const STATUS_LABELS = {
  pending: "En attente",
  sample_received: "Echantillon recu",
  processing: "En cours d'analyse",
  validation: "Validation biologiste",
  ready: "Pret",
};

const SECTION_LABELS = {
  biochemistry: "Biochimie",
  hematology: "Hematologie",
  microbiology: "Microbiologie",
  serology: "Serologie",
  molecular: "Biologie moleculaire",
  immunology: "Immunologie",
  pathology: "Anatomopathologie",
  other: "Autre",
};

const PRIORITY_LABELS = {
  routine: "Routine",
  urgent: "Urgent",
  stat: "STAT",
};

function labelFor(map, key, fallback = "-") {
  return map[key] || fallback;
}

function parseIsoDate(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function metricStats(metrics) {
  const source = Array.isArray(metrics) ? metrics : [];
  let abnormalMetricsCount = 0;
  let criticalMetricsCount = 0;

  for (const metric of source) {
    const flag = String(metric?.flag || "normal").toLowerCase();
    const isCritical = flag === "critical_low" || flag === "critical_high";
    const isAbnormal = isCritical || flag === "low" || flag === "high";
    if (isAbnormal) abnormalMetricsCount += 1;
    if (isCritical) criticalMetricsCount += 1;
  }

  return {
    abnormalMetricsCount,
    criticalMetricsCount,
  };
}

function estimateReadyAt(report) {
  if (!report || report.status === "ready") {
    return null;
  }
  const start = parseIsoDate(report.receivedAt) || parseIsoDate(report.collectedAt) || parseIsoDate(report.createdAt);
  if (!start) {
    return null;
  }
  const hours = Number(report.estimatedTurnaroundHours || 24);
  if (!Number.isFinite(hours) || hours <= 0) {
    return null;
  }
  return new Date(start.getTime() + hours * 60 * 60 * 1000).toISOString();
}

function buildStatusHistory(report) {
  const source = Array.isArray(report.statusHistory) ? report.statusHistory : [];
  if (source.length > 0) {
    return source
      .map((entry) => ({
        id: entry.id || null,
        status: entry.status || report.status || "pending",
        statusLabel: labelFor(STATUS_LABELS, entry.status, "En attente"),
        at: entry.at || report.reportedAt || report.createdAt,
        source: entry.source || "system",
        comment: entry.comment || null,
      }))
      .sort((a, b) => new Date(a.at) - new Date(b.at));
  }

  return [
    {
      id: null,
      status: report.status || "pending",
      statusLabel: labelFor(STATUS_LABELS, report.status, "En attente"),
      at: report.reportedAt || report.createdAt,
      source: "legacy",
      comment: "Historique non disponible pour ce rapport ancien.",
    },
  ];
}

function safeReportSummary(report) {
  const stats = metricStats(report.metrics);
  const status = report.status || "pending";
  const labSection = report.labSection || "other";
  const priority = report.priority || "routine";
  const sampleType = report.sampleType || "blood";

  return {
    id: report.id,
    analysisName: report.analysisName,
    status,
    statusLabel: labelFor(STATUS_LABELS, status, "En attente"),
    priority,
    priorityLabel: labelFor(PRIORITY_LABELS, priority, "Routine"),
    labSection,
    labSectionLabel: labelFor(SECTION_LABELS, labSection, "Autre"),
    sampleType,
    reportedAt: report.reportedAt,
    createdAt: report.createdAt,
    collectedAt: report.collectedAt || null,
    receivedAt: report.receivedAt || null,
    validatedAt: report.validatedAt || null,
    estimatedReadyAt: estimateReadyAt(report),
    estimatedTurnaroundHours: Number(report.estimatedTurnaroundHours || 24),
    fastingRequired: Boolean(report.fastingRequired),
    fastingConfirmed: Boolean(report.fastingConfirmed),
    hasPdf: Boolean(report.pdfFileName),
    patientActionRequired: Array.isArray(report.patientActionItems) && report.patientActionItems.length > 0,
    ...stats,
  };
}

function dashboardSummary(reports) {
  const statusBreakdown = {
    pending: 0,
    sample_received: 0,
    processing: 0,
    validation: 0,
    ready: 0,
  };

  const sectionBreakdown = {
    biochemistry: 0,
    hematology: 0,
    microbiology: 0,
    serology: 0,
    molecular: 0,
    immunology: 0,
    pathology: 0,
    other: 0,
  };

  const priorityBreakdown = {
    routine: 0,
    urgent: 0,
    stat: 0,
  };

  let criticalReports = 0;
  let actionableReports = 0;
  let readyWithTat = 0;
  let tatHoursCumulated = 0;

  for (const report of reports) {
    const summary = safeReportSummary(report);
    const statusKey = summary.status;
    const sectionKey = summary.labSection;
    const priorityKey = summary.priority;

    if (statusBreakdown[statusKey] !== undefined) statusBreakdown[statusKey] += 1;
    if (sectionBreakdown[sectionKey] !== undefined) sectionBreakdown[sectionKey] += 1;
    if (priorityBreakdown[priorityKey] !== undefined) priorityBreakdown[priorityKey] += 1;

    if (summary.criticalMetricsCount > 0) criticalReports += 1;
    if (summary.patientActionRequired) actionableReports += 1;

    if (summary.status === "ready") {
      const start = parseIsoDate(summary.collectedAt) || parseIsoDate(summary.createdAt);
      const end = parseIsoDate(summary.validatedAt) || parseIsoDate(summary.reportedAt);
      if (start && end && end > start) {
        tatHoursCumulated += (end.getTime() - start.getTime()) / (1000 * 60 * 60);
        readyWithTat += 1;
      }
    }
  }

  return {
    total: reports.length,
    ready: statusBreakdown.ready,
    inProgress:
      statusBreakdown.pending +
      statusBreakdown.sample_received +
      statusBreakdown.processing +
      statusBreakdown.validation,
    criticalReports,
    actionableReports,
    averageTurnaroundHours:
      readyWithTat > 0 ? Number((tatHoursCumulated / readyWithTat).toFixed(1)) : null,
    statusBreakdown,
    sectionBreakdown,
    priorityBreakdown,
  };
}

function applyReportFilters(reports, query) {
  const from = parseIsoDate(query.from);
  const to = parseIsoDate(query.to);
  if (to) {
    to.setUTCHours(23, 59, 59, 999);
  }
  const status = normalizeReportStatus(query.status);
  const section = query.section ? normalizeLabSection(query.section) : null;
  const priority = query.priority ? normalizePriority(query.priority) : null;
  const search = String(query.q || "").trim().toLowerCase();
  const abnormalOnly = ["1", "true", "yes", "oui"].includes(
    String(query.abnormalOnly || "").trim().toLowerCase()
  );

  return reports
    .filter((report) => {
      if (from && new Date(report.reportedAt) < from) return false;
      if (to && new Date(report.reportedAt) > to) return false;
      if (status && report.status !== status) return false;
      if (section && (report.labSection || "other") !== section) return false;
      if (priority && (report.priority || "routine") !== priority) return false;
      if (search && !String(report.analysisName || "").toLowerCase().includes(search)) return false;
      if (abnormalOnly) {
        const { abnormalMetricsCount } = metricStats(report.metrics);
        if (abnormalMetricsCount === 0) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.reportedAt) - new Date(a.reportedAt));
}

router.get("/", (req, res) => {
  const allReports = getReportsByPatient(req.user.id);
  const filteredReports = applyReportFilters(allReports, req.query || {});

  return res.json({
    reports: filteredReports.map(safeReportSummary),
    dashboard: {
      all: dashboardSummary(allReports),
      filtered: dashboardSummary(filteredReports),
    },
  });
});

router.get("/dashboard", (req, res) => {
  const reports = getReportsByPatient(req.user.id);
  return res.json({ dashboard: dashboardSummary(reports) });
});

router.get("/:id", (req, res) => {
  const report = findReportById(req.params.id);
  if (!report || report.patientId !== req.user.id) {
    return res.status(404).json({ error: "Rapport introuvable." });
  }

  const summary = safeReportSummary(report);

  return res.json({
    report: {
      ...summary,
      dossierNumber: report.dossierNumber || null,
      patientBirthDate: report.patientBirthDate || null,
      notes: report.notes,
      metrics: Array.isArray(report.metrics) ? report.metrics : [],
      interpretation: report.interpretation || null,
      recommendation: report.recommendation || null,
      patientActionItems: Array.isArray(report.patientActionItems) ? report.patientActionItems : [],
      biologisteName: report.biologisteName || null,
      statusHistory: buildStatusHistory(report),
      notifiedAt: report.notifiedAt || null,
      notificationMode: report.notificationMode || null,
      notificationError: report.notificationError || null,
    },
  });
});

router.get("/:id/pdf", (req, res) => {
  const report = findReportById(req.params.id);
  if (!report || report.patientId !== req.user.id) {
    return res.status(404).json({ error: "Rapport introuvable." });
  }
  if (!report.pdfFileName) {
    return res.status(404).json({ error: "PDF non disponible pour ce rapport." });
  }

  const filePath = path.join(dirs.reports, report.pdfFileName);
  return res.sendFile(filePath);
});

module.exports = router;
