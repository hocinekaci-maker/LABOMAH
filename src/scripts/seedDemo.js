const { randomUUID } = require("crypto");
const bcrypt = require("bcryptjs");
const {
  addReport,
  addUser,
  ensureStorage,
  findUserByEmail,
  getReportsByPatient,
  updateReport,
  updateUser,
} = require("../lib/store");
const { finalizeReadyReport } = require("../services/reportWorkflow");

async function main() {
  ensureStorage();

  const demoEmail = "patient.demo@example.com";
  let patient = findUserByEmail(demoEmail);

  if (!patient) {
    patient = addUser({
      id: randomUUID(),
      firstName: "Demo",
      lastName: "Patient",
      email: demoEmail,
      birthDate: "1998-06-18",
      dossierNumber: "123C0101BC0001",
      passwordHash: await bcrypt.hash("Test@1234", 12),
      tokenVersion: 0,
      personalAccessCodeHash: null,
      personalAccessCodeIssuedAt: null,
      personalAccessCodeExpiresAt: null,
      createdAt: new Date().toISOString(),
    });
    console.log("Patient demo cree:", demoEmail);
  } else {
    if (!patient.dossierNumber || !patient.birthDate) {
      patient = updateUser(patient.id, (current) => ({
        ...current,
        dossierNumber: current.dossierNumber || "123C0101BC0001",
        birthDate: current.birthDate || "1998-06-18",
      }));
    }
    console.log("Patient demo deja existant:", demoEmail);
  }

  const existingReports = getReportsByPatient(patient.id);
  if (existingReports.length > 0) {
    console.log("Des rapports existent deja pour ce patient, seed ignore.");
    return;
  }

  const readyReport = addReport({
    id: randomUUID(),
    patientId: patient.id,
    dossierNumber: patient.dossierNumber || "123C0101BC0001",
    patientBirthDate: patient.birthDate || "1998-06-18",
    analysisName: "Bilan sanguin complet",
    status: "ready",
    reportedAt: new Date().toISOString(),
    collectedAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    receivedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    validatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    labSection: "hematology",
    priority: "urgent",
    sampleType: "blood",
    fastingRequired: true,
    fastingConfirmed: true,
    estimatedTurnaroundHours: 24,
    biologisteName: "Dr N. Benali",
    interpretation: "Hemogramme globalement satisfaisant avec hyperglycemie moderee a confirmer.",
    recommendation: "Refaire une glycemie a jeun dans 7 jours.",
    patientActionItems: ["Partager le rapport au medecin traitant", "Surveiller les symptomes cliniques"],
    statusHistory: [
      {
        id: randomUUID(),
        status: "sample_received",
        at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        source: "seed",
        comment: "Echantillon recu au laboratoire.",
      },
      {
        id: randomUUID(),
        status: "processing",
        at: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
        source: "seed",
        comment: "Phase analytique automatisee.",
      },
      {
        id: randomUUID(),
        status: "validation",
        at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        source: "seed",
        comment: "Validation technique et biologique.",
      },
    ],
    createdAt: new Date().toISOString(),
    metrics: [
      {
        name: "Hemoglobine",
        value: "13.8",
        unit: "g/dL",
        referenceRange: "12.0 - 16.0",
        flag: "normal",
      },
      {
        name: "Glucose",
        value: "1.24",
        unit: "g/L",
        referenceRange: "0.70 - 1.10",
        flag: "high",
      },
    ],
    notes: "Aucun commentaire particulier.",
    pdfFileName: null,
    notifiedAt: null,
    notificationMode: null,
    notificationPreviewPath: null,
    notificationMessageId: null,
    notificationError: null,
  });

  const finalized = await finalizeReadyReport(readyReport, patient);
  updateReport(readyReport.id, () => finalized);

  addReport({
    id: randomUUID(),
    patientId: patient.id,
    dossierNumber: patient.dossierNumber || "123C0101BC0001",
    patientBirthDate: patient.birthDate || "1998-06-18",
    analysisName: "Ionogramme",
    status: "processing",
    reportedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    collectedAt: new Date(Date.now() - 5.5 * 24 * 60 * 60 * 1000).toISOString(),
    receivedAt: new Date(Date.now() - 5.4 * 24 * 60 * 60 * 1000).toISOString(),
    labSection: "biochemistry",
    priority: "routine",
    sampleType: "blood",
    fastingRequired: false,
    fastingConfirmed: false,
    estimatedTurnaroundHours: 48,
    biologisteName: null,
    interpretation: null,
    recommendation: null,
    patientActionItems: [],
    statusHistory: [
      {
        id: randomUUID(),
        status: "sample_received",
        at: new Date(Date.now() - 5.4 * 24 * 60 * 60 * 1000).toISOString(),
        source: "seed",
        comment: "Echantillon recu.",
      },
      {
        id: randomUUID(),
        status: "processing",
        at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        source: "seed",
        comment: "Analyse en cours sur automate.",
      },
    ],
    createdAt: new Date().toISOString(),
    metrics: [
      {
        name: "Sodium",
        value: "139",
        unit: "mmol/L",
        referenceRange: "135 - 145",
        flag: "normal",
      },
      {
        name: "Potassium",
        value: "4.2",
        unit: "mmol/L",
        referenceRange: "3.5 - 5.1",
        flag: "normal",
      },
    ],
    notes: "En cours de validation biologiste.",
    pdfFileName: null,
    notifiedAt: null,
    notificationMode: null,
    notificationPreviewPath: null,
    notificationMessageId: null,
    notificationError: null,
  });

  console.log("Seed termine.");
  console.log("Login demo:");
  console.log("email =", demoEmail);
  console.log("password = Test@1234");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
