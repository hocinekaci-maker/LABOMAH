const express = require("express");
const { randomUUID } = require("crypto");
const { internalApiKey } = require("../config");
const { finalizeReadyReport } = require("../services/reportWorkflow");
const {
  appendAudit,
  findReportById,
  findUserById,
  updateReport,
} = require("../lib/store");
const { isReadyStatus } = require("../utils/validators");
const { ingestReadyReport } = require("../services/readyReportIntake");

const router = express.Router();

function requireInternalKey(req, res, next) {
  const provided = String(req.headers["x-internal-api-key"] || "").trim();
  if (!provided || provided !== internalApiKey) {
    return res.status(403).json({ error: "Acces interne refuse." });
  }
  return next();
}

router.use(requireInternalKey);

router.post("/reports", async (req, res) => {
  try {
    const report = await ingestReadyReport(req.body || {}, "internal_api");
    return res.status(201).json({ report });
  } catch (error) {
    return res.status(error.status || 500).json({
      error: error.error || "Erreur interne du serveur.",
      ...(error.details ? { details: error.details } : {}),
    });
  }
});

router.patch("/reports/:id/status", async (req, res) => {
  const report = findReportById(req.params.id);
  if (!report) {
    return res.status(404).json({ error: "Rapport introuvable." });
  }

  if (!isReadyStatus(req.body?.status)) {
    return res
      .status(400)
      .json({ error: "Utilisez status=ready pour finaliser ce rapport." });
  }

  let updated = updateReport(report.id, (current) => ({
    ...current,
    status: "ready",
    validatedAt: current.validatedAt || new Date().toISOString(),
    statusHistory: [
      ...(Array.isArray(current.statusHistory) ? current.statusHistory : []),
      {
        id: randomUUID(),
        status: "ready",
        at: new Date().toISOString(),
        source: "internal_api_patch",
        comment: "Statut force a ready par API interne.",
      },
    ],
  }));

  const patient = findUserById(report.patientId);
  if (!patient) {
    return res.status(400).json({
      error: "Patient introuvable pour ce rapport.",
    });
  }
  try {
    updated = await finalizeReadyReport(updated, patient);
    updated = updateReport(report.id, () => updated);
  } catch (error) {
    updated = updateReport(report.id, (current) => ({
      ...current,
      notificationError: error.message,
    }));
  }

  appendAudit("report.status_changed", {
    reportId: report.id,
    from: report.status,
    to: "ready",
  });

  return res.json({ report: updated });
});

module.exports = router;
