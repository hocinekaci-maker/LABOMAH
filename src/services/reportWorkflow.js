const { sendResultReadyEmail } = require("../lib/mailer");
const { randomUUID } = require("crypto");

async function finalizeReadyReport(report, patient) {
  const next = { ...report };

  if (!next.pdfFileName) {
    throw new Error("Le fichier PDF est obligatoire pour publier un rapport pret.");
  }

  const emailResult = await sendResultReadyEmail(patient, next);
  next.status = "ready";
  next.validatedAt = next.validatedAt || next.reportedAt || new Date().toISOString();
  next.notifiedAt = new Date().toISOString();
  next.notificationMode = emailResult.mode;
  next.notificationPreviewPath = emailResult.previewPath || null;
  next.notificationMessageId = emailResult.messageId || null;
  next.notificationError = null;
  const history = Array.isArray(next.statusHistory) ? next.statusHistory : [];
  const last = history[history.length - 1];
  if (!last || last.status !== "ready") {
    history.push({
      id: randomUUID(),
      status: "ready",
      at: new Date().toISOString(),
      source: "notification_service",
      comment: "Rapport publie dans le portail patient et notification envoyee.",
    });
  }
  next.statusHistory = history;

  return next;
}

module.exports = { finalizeReadyReport };
