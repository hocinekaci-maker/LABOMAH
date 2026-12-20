const form = document.getElementById("backofficeForm");
const messageEl = document.getElementById("backofficeMessage");

const keyInput = document.getElementById("internalKey");
const emailInput = document.getElementById("patientEmail");
const dossierInput = document.getElementById("dossierNumber");
const birthDateInput = document.getElementById("patientBirthDate");
const analysisInput = document.getElementById("analysisName");

const labSectionInput = document.getElementById("labSection");
const sampleTypeInput = document.getElementById("sampleType");
const receivedAtInput = document.getElementById("receivedAt");

const pdfInput = document.getElementById("pdfFile");
const statusPendingInput = document.getElementById("statusPending");
const statusReadyInput = document.getElementById("statusReady");
const pdfRow = document.getElementById("pdfRow");
const submitBtn = document.getElementById("submitBtn");

const STORAGE_KEY = "g2_internal_api_key";

function showMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.style.color = isError ? "#b6482f" : "#1b8f6a";
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Lecture du fichier PDF impossible."));
    reader.readAsDataURL(file);
  });
}

function toIsoDateTime(raw) {
  const value = String(raw || "").trim();
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

async function sendReport() {
  const apiKey = keyInput.value.trim();
  const patientEmail = emailInput.value.trim();
  const dossierNumber = dossierInput.value.trim().toUpperCase().replace(/\s+/g, "");
  const patientBirthDate = birthDateInput.value.trim();
  const analysisName = analysisInput.value.trim();

  const statusInput = document.querySelector('input[name="reportStatus"]:checked');
  const status = statusInput ? statusInput.value : "pending";
  const file = pdfInput.files?.[0] || null;

  if (!apiKey || !patientEmail || !dossierNumber || !patientBirthDate || !analysisName) {
    throw new Error("Tous les champs obligatoires doivent etre remplis.");
  }

  const metrics = [];

  dossierInput.value = dossierNumber;

  let pdfBase64 = null;
  if (status === "ready") {
    if (file) {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        throw new Error("Le fichier doit etre un PDF.");
      }
      pdfBase64 = await readFileAsDataUrl(file);
    }
    if (!pdfBase64) {
      throw new Error("Pour status=ready, fournissez un PDF.");
    }
  }

  const body = {
    patientEmail,
    dossierNumber,
    patientBirthDate,
    analysisName,
    status,
    notes: null,
    metrics,
    ...(pdfBase64 ? { pdfBase64 } : {}),
    labSection: labSectionInput.value,
    priority: "routine",
    sampleType: sampleTypeInput.value,
    collectedAt: null,
    receivedAt: toIsoDateTime(receivedAtInput.value),
    biologisteName: null,
    fastingRequired: false,
    fastingConfirmed: false,
    interpretation: null,
    recommendation: null,
  };

  const response = await fetch("/api/internal/reports", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-internal-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = Array.isArray(payload.details) ? ` ${payload.details.join(" ")}` : "";
    throw new Error(`${payload.error || `Erreur HTTP ${response.status}`}${details}`);
  }

  return payload.report;
}

function syncModeUi() {
  const isReady = statusReadyInput.checked;
  pdfRow.classList.toggle("hidden", !isReady);
  pdfInput.required = false;
  if (!isReady) {
    pdfInput.value = "";
  }
  submitBtn.textContent = isReady ? "Publier et notifier" : "Enregistrer en attente";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("Envoi en cours...");

  try {
    const report = await sendReport();
    localStorage.setItem(STORAGE_KEY, keyInput.value.trim());

    if (report.status === "ready") {
      showMessage(
        `Succes. Rapport ${report.id} publie. ${
          report.notificationError ? `Notification en echec: ${report.notificationError}` : "Patient notifie."
        }`,
        Boolean(report.notificationError)
      );
    } else {
      showMessage(`Succes. Rapport ${report.id} enregistre (${report.status}).`);
    }

    form.reset();
    statusPendingInput.checked = true;
    keyInput.value = localStorage.getItem(STORAGE_KEY) || "";
    syncModeUi();
  } catch (error) {
    showMessage(error.message, true);
  }
});

(() => {
  keyInput.value = localStorage.getItem(STORAGE_KEY) || "";
  syncModeUi();
  statusPendingInput.addEventListener("change", syncModeUi);
  statusReadyInput.addEventListener("change", syncModeUi);
})();
