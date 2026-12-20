const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");
const { dirs } = require("../config");

function line(doc, label, value) {
  doc
    .font("Helvetica-Bold")
    .text(`${label}: `, { continued: true })
    .font("Helvetica")
    .text(String(value || "-"));
}

function statusLabel(status) {
  if (status === "ready") return "Pret";
  if (status === "validation") return "Validation biologiste";
  if (status === "processing") return "En cours d'analyse";
  if (status === "sample_received") return "Echantillon recu";
  return "En attente";
}

function priorityLabel(priority) {
  if (priority === "stat") return "STAT";
  if (priority === "urgent") return "Urgent";
  return "Routine";
}

function metricFlagLabel(flag) {
  if (flag === "critical_low") return "critique bas";
  if (flag === "critical_high") return "critique haut";
  if (flag === "low") return "bas";
  if (flag === "high") return "haut";
  return "normal";
}

async function generateReportPdf({ patient, report }) {
  const fileName = `${report.id}.pdf`;
  const fullPath = path.join(dirs.reports, fileName);

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const stream = fs.createWriteStream(fullPath);
    doc.pipe(stream);

    doc.fontSize(20).font("Helvetica-Bold").text("Rapport d'Analyse");
    doc.moveDown();
    line(doc, "Patient", `${patient.firstName} ${patient.lastName}`);
    line(doc, "Email", patient.email);
    line(doc, "Numero de dossier", report.dossierNumber || patient.dossierNumber || "-");
    line(doc, "Analyse", report.analysisName);
    line(doc, "Statut", statusLabel(report.status));
    line(doc, "Section laboratoire", report.labSection || "other");
    line(doc, "Priorite", priorityLabel(report.priority));
    line(doc, "Type d'echantillon", report.sampleType || "blood");
    line(doc, "A jeun requis", report.fastingRequired ? "Oui" : "Non");
    line(
      doc,
      "A jeun confirme",
      report.fastingRequired ? (report.fastingConfirmed ? "Oui" : "Non") : "-"
    );
    line(doc, "Preleve le", report.collectedAt ? new Date(report.collectedAt).toLocaleString("fr-FR") : "-");
    line(doc, "Recu au labo", report.receivedAt ? new Date(report.receivedAt).toLocaleString("fr-FR") : "-");
    line(doc, "Valide par biologiste", report.biologisteName || (report.validatedAt ? "Oui" : "-"));
    line(
      doc,
      "Validation technique",
      report.validatedAt ? new Date(report.validatedAt).toLocaleString("fr-FR") : "-"
    );
    line(doc, "Date du rapport", new Date(report.reportedAt).toLocaleString("fr-FR"));
    doc.moveDown();

    doc.font("Helvetica-Bold").fontSize(13).text("Resultats");
    doc.moveDown(0.5);

    for (const metric of report.metrics || []) {
      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(metric.name, { continued: true })
        .font("Helvetica")
        .text(`  ->  ${metric.value} ${metric.unit || ""} (${metricFlagLabel(metric.flag)})`);
      if (metric.referenceRange) {
        doc.font("Helvetica-Oblique").fontSize(10).text(`Reference: ${metric.referenceRange}`);
      }
      if (metric.method) {
        doc.font("Helvetica").fontSize(9.5).text(`Methode: ${metric.method}`);
      }
      if (metric.interpretation) {
        doc.font("Helvetica").fontSize(9.5).text(`Interpretation: ${metric.interpretation}`);
      }
      doc.moveDown(0.35);
    }

    if (report.interpretation) {
      doc.moveDown();
      doc.font("Helvetica-Bold").text("Interpretation globale:");
      doc.font("Helvetica").text(report.interpretation);
    }

    if (report.recommendation) {
      doc.moveDown();
      doc.font("Helvetica-Bold").text("Recommandation patient:");
      doc.font("Helvetica").text(report.recommendation);
    }

    if (Array.isArray(report.patientActionItems) && report.patientActionItems.length > 0) {
      doc.moveDown();
      doc.font("Helvetica-Bold").text("Actions a realiser:");
      doc.font("Helvetica");
      for (const action of report.patientActionItems) {
        doc.text(`- ${String(action)}`);
      }
    }

    if (report.notes) {
      doc.moveDown();
      doc.font("Helvetica-Bold").text("Commentaire:");
      doc.font("Helvetica").text(report.notes);
    }

    doc.moveDown();
    doc
      .fontSize(9)
      .fillColor("#666")
      .text("Document genere automatiquement par LABOMAH.");
    doc.end();

    stream.on("finish", resolve);
    stream.on("error", reject);
  });

  return fileName;
}

function extractBase64Pdf(input) {
  const raw = String(input || "").trim();
  if (!raw) {
    throw new Error("pdfBase64 manquant.");
  }
  const dataUriMatch = raw.match(/^data:application\/pdf;base64,(.+)$/i);
  return (dataUriMatch ? dataUriMatch[1] : raw).replace(/\s+/g, "");
}

function archiveProvidedPdf({ reportId, pdfBase64 }) {
  const base64 = extractBase64Pdf(pdfBase64);
  const buffer = Buffer.from(base64, "base64");
  if (buffer.length < 5 || buffer.subarray(0, 4).toString("utf-8") !== "%PDF") {
    throw new Error("Le PDF fourni est invalide (signature %PDF absente).");
  }
  const fileName = `${reportId}.pdf`;
  const fullPath = path.join(dirs.reports, fileName);
  fs.writeFileSync(fullPath, buffer);
  return fileName;
}

module.exports = { generateReportPdf, archiveProvidedPdf };
