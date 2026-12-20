const { randomUUID } = require("crypto");
const { archiveProvidedPdf } = require("../lib/pdf");
const {
  addReport,
  appendAudit,
  findUserByEmail,
  findUserByDossier,
  getReportsByPatient,
  updateReport,
  updateUser,
} = require("../lib/store");
const { validateCreateReport } = require("../utils/validators");
const { finalizeReadyReport } = require("./reportWorkflow");

function httpError(status, error, details) {
  const out = { status, error };
  if (details) {
    out.details = details;
  }
  return out;
}

function normalizeKey(value) {
  return String(value || "").trim().toLowerCase();
}

function buildStatusEvent(status, source, comment) {
  return {
    id: randomUUID(),
    status,
    at: new Date().toISOString(),
    source,
    comment: comment || null,
  };
}

function buildInitialStatusHistory(value, source) {
  const history = [];
  history.push(buildStatusEvent("pending", source, "Demande enregistree dans le SI laboratoire."));
  if (value.status !== "pending") {
    history.push(buildStatusEvent(value.status, source, "Mise a jour du workflow laboratoire."));
  }
  return history;
}

function appendStatusHistory(report, nextStatus, source, comment) {
  const existing = Array.isArray(report.statusHistory) ? report.statusHistory : [];
  const last = existing[existing.length - 1];
  if (last && last.status === nextStatus) {
    return existing;
  }
  return [...existing, buildStatusEvent(nextStatus, source, comment)];
}

function findLatestPendingReport(patientId, analysisName) {
  const key = normalizeKey(analysisName);
  if (!key) {
    return null;
  }
  const all = getReportsByPatient(patientId)
    .filter((report) => report.status !== "ready" && normalizeKey(report.analysisName) === key)
    .sort((a, b) => new Date(b.createdAt || b.reportedAt) - new Date(a.createdAt || a.reportedAt));
  return all[0] || null;
}

async function ingestReadyReport(payload, source = "unknown") {
  const { errors, value } = validateCreateReport(payload || {});
  if (errors.length > 0) {
    throw httpError(400, "Validation impossible.", errors);
  }

  const patient = findUserByEmail(value.patientEmail);
  if (!patient) {
    throw httpError(404, "Patient introuvable.");
  }

  const normalizedPatientBirth = String(patient.birthDate || "").slice(0, 10);
  if (normalizedPatientBirth && normalizedPatientBirth !== value.patientBirthDate) {
    throw httpError(
      400,
      "Date de naissance differente de celle du compte patient."
    );
  }

  if (value.dossierNumber) {
    const existingWithDossier = findUserByDossier(value.dossierNumber);
    if (existingWithDossier && existingWithDossier.id !== patient.id) {
      throw httpError(
        400,
        "Ce numero de dossier est deja attribue a un autre patient."
      );
    }
  }

  updateUser(patient.id, (current) => ({
    ...current,
    birthDate: value.patientBirthDate || current.birthDate || null,
    dossierNumber: value.dossierNumber,
  }));

  const pendingToFinalize =
    value.status === "ready" ? findLatestPendingReport(patient.id, value.analysisName) : null;
  const reportId = pendingToFinalize?.id || randomUUID();
  let uploadedPdfFileName = null;
  if (value.status === "ready" && value.pdfBase64) {
    try {
      uploadedPdfFileName = archiveProvidedPdf({
        reportId,
        pdfBase64: value.pdfBase64,
      });
    } catch (error) {
      throw httpError(400, error.message);
    }
  }

  let report = null;
  if (pendingToFinalize) {
    report = updateReport(pendingToFinalize.id, (current) => ({
      ...current,
      analysisName: value.analysisName,
      dossierNumber: value.dossierNumber,
      patientBirthDate: value.patientBirthDate,
      status: value.status,
      reportedAt: value.reportedAt,
      collectedAt: value.collectedAt || current.collectedAt || null,
      receivedAt: value.receivedAt || current.receivedAt || null,
      validatedAt: value.validatedAt || current.validatedAt || null,
      labSection: value.labSection || current.labSection || "other",
      priority: value.priority || current.priority || "routine",
      sampleType: value.sampleType || current.sampleType || "blood",
      fastingRequired: Boolean(value.fastingRequired),
      fastingConfirmed: Boolean(value.fastingConfirmed),
      estimatedTurnaroundHours:
        Number(value.estimatedTurnaroundHours || current.estimatedTurnaroundHours || 24),
      biologisteName: value.biologisteName || current.biologisteName || null,
      interpretation: value.interpretation || current.interpretation || null,
      recommendation: value.recommendation || current.recommendation || null,
      patientActionItems: value.patientActionItems || current.patientActionItems || [],
      metrics: value.metrics,
      notes: value.notes || current.notes || null,
      pdfFileName: uploadedPdfFileName || current.pdfFileName || null,
      statusHistory: appendStatusHistory(
        current,
        value.status,
        source,
        value.status === "ready"
          ? "Resultats finalises et diffuses au patient."
          : "Mise a jour du statut via integration."
      ),
      notifiedAt: null,
      notificationMode: null,
      notificationPreviewPath: null,
      notificationMessageId: null,
      notificationError: null,
    }));
  } else {
    report = addReport({
      id: reportId,
      patientId: patient.id,
      dossierNumber: value.dossierNumber,
      patientBirthDate: value.patientBirthDate,
      analysisName: value.analysisName,
      status: value.status,
      reportedAt: value.reportedAt,
      collectedAt: value.collectedAt,
      receivedAt: value.receivedAt,
      validatedAt: value.validatedAt,
      labSection: value.labSection,
      priority: value.priority,
      sampleType: value.sampleType,
      fastingRequired: Boolean(value.fastingRequired),
      fastingConfirmed: Boolean(value.fastingConfirmed),
      estimatedTurnaroundHours: value.estimatedTurnaroundHours,
      biologisteName: value.biologisteName,
      interpretation: value.interpretation,
      recommendation: value.recommendation,
      patientActionItems: value.patientActionItems,
      createdAt: new Date().toISOString(),
      metrics: value.metrics,
      notes: value.notes,
      statusHistory: buildInitialStatusHistory(value, source),
      pdfFileName: uploadedPdfFileName,
      notifiedAt: null,
      notificationMode: null,
      notificationPreviewPath: null,
      notificationMessageId: null,
      notificationError: null,
    });
  }

  if (value.status === "ready") {
    try {
      report = await finalizeReadyReport(report, patient);
      report = updateReport(report.id, () => report);
    } catch (error) {
      report = updateReport(report.id, (current) => ({
        ...current,
        notificationError: error.message,
      }));
    }
  }

  appendAudit(pendingToFinalize ? "report.updated_to_ready" : "report.created", {
    reportId: report.id,
    patientId: patient.id,
    dossierNumber: value.dossierNumber,
    status: report.status,
    source,
  });

  return report;
}

module.exports = { ingestReadyReport, httpError };
