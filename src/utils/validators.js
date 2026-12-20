const { captchaEnabled } = require("../config");

function normalizeText(value) {
  return String(value || "").trim(); // le résultat saisie doit étre de type string + supprimer les espaces 
}

function normalizeEmail(value) {
  return normalizeText(value).toLowerCase(); // Email doit étre écrit toujours en minuscules
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidDate(value) {
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
}

function normalizeBirthDate(value) {
  const raw = normalizeText(value);
  if (!raw) {
    return null;
  }
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

function normalizeDossierNumber(value) {
  return normalizeText(value).toUpperCase().replace(/\s+/g, "");
}

function isValidDossierNumber(value) {
  return /^[A-Z0-9-]{4,40}$/.test(String(value || ""));
}

function normalizeBoolean(value, defaultValue = false) {
  if (typeof value === "boolean") {
    return value;
  }
  if (value === null || value === undefined) {
    return defaultValue;
  }
  const raw = normalizeText(value).toLowerCase();
  if (!raw) {
    return defaultValue;
  }
  return ["1", "true", "yes", "oui", "ok"].includes(raw);
}

function normalizeOptionalIsoDate(value) {
  const raw = normalizeText(value);
  if (!raw) {
    return null;
  }
  if (!isValidDate(raw)) {
    return null;
  }
  return new Date(raw).toISOString();
}

function parseNumericValue(value) {
  const raw = normalizeText(value).replace(",", ".");
  if (!raw) {
    return null;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return parsed;
}

function parseReferenceRange(rangeText) {
  const raw = normalizeText(rangeText);
  if (!raw) {
    return null;
  }
  const match = raw.match(/(-?\d+(?:[.,]\d+)?)\s*(?:-|a|to|->|–|—)\s*(-?\d+(?:[.,]\d+)?)/i);
  if (!match) {
    return null;
  }
  const first = parseNumericValue(match[1]);
  const second = parseNumericValue(match[2]);
  if (first === null || second === null) {
    return null;
  }
  if (first <= second) {
    return { low: first, high: second };
  }
  return { low: second, high: first };
}

function normalizeMetricFlag(value) {
  const raw = normalizeText(value)
    .toLowerCase()
    .replace(/[\s_-]+/g, "_");
  if (!raw) {
    return null;
  }
  if (["normal", "ok", "normale"].includes(raw)) {
    return "normal";
  }
  if (["low", "bas", "basse"].includes(raw)) {
    return "low";
  }
  if (["high", "haut", "haute"].includes(raw)) {
    return "high";
  }
  if (["critical_low", "critique_bas", "critique_basse"].includes(raw)) {
    return "critical_low";
  }
  if (["critical_high", "critique_haut", "critique_haute"].includes(raw)) {
    return "critical_high";
  }
  return null;
}

function inferMetricFlag(metric) {
  const explicit = normalizeMetricFlag(metric.flag);
  if (explicit) {
    return explicit;
  }

  const valueNumber = parseNumericValue(metric.value);
  const range = parseReferenceRange(metric.referenceRange);
  const criticalLow = parseNumericValue(metric.criticalLow);
  const criticalHigh = parseNumericValue(metric.criticalHigh);

  if (valueNumber === null) {
    return "normal";
  }
  if (criticalLow !== null && valueNumber < criticalLow) {
    return "critical_low";
  }
  if (criticalHigh !== null && valueNumber > criticalHigh) {
    return "critical_high";
  }
  if (!range) {
    return "normal";
  }
  if (valueNumber < range.low) {
    return "low";
  }
  if (valueNumber > range.high) {
    return "high";
  }
  return "normal";
}

function readCaptchaFields(payload) {
  return {
    captchaToken: normalizeText(payload.captchaToken),
    captchaAnswer: normalizeText(payload.captchaAnswer),
  };
}

function validateCaptchaFields(payload, errors) {
  const captcha = readCaptchaFields(payload);
  if (!captchaEnabled) {
    return captcha;
  }
  if (!captcha.captchaToken) {
    errors.push("Captcha token obligatoire.");
  }
  if (!captcha.captchaAnswer) {
    errors.push("Captcha obligatoire.");
  }
  return captcha;
}

function validateRegistration(payload) {
  const errors = [];
  const firstName = normalizeText(payload.firstName);
  const lastName = normalizeText(payload.lastName);
  const email = normalizeEmail(payload.email);
  const birthDateRaw = normalizeText(payload.birthDate);
  const birthDate = normalizeBirthDate(birthDateRaw);
  const password = String(payload.password || "");
  const passwordConfirm = String(payload.passwordConfirm || "");
  const captcha = validateCaptchaFields(payload, errors);

  if (firstName.length < 2 || firstName.length > 60) {
    errors.push("Le prenom doit contenir entre 2 et 60 caracteres.");
  }
  if (lastName.length < 2 || lastName.length > 60) {
    errors.push("Le nom doit contenir entre 2 et 60 caracteres.");
  }
  if (!isValidEmail(email)) {
    errors.push("Email invalide.");
  }
  if (birthDateRaw && !birthDate) {
    errors.push("Date de naissance invalide.");
  }
  // Le mot de passe doit contenir au moins 8 caracteres
  if (password.length < 8) {   
    errors.push("Le mot de passe doit contenir au moins 8 caracteres.");
  }
  // le mot de passe doit contenit une majuscule + minuscule + chiffre
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    errors.push("Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre.");
  } // minimum 8 caractères + majuscule + minuscule + chiffre
  if (password !== passwordConfirm) {
    errors.push("La confirmation du mot de passe ne correspond pas.");
  }

  return {
    errors,
    value: {
      firstName,
      lastName,
      email,
      birthDate,
      password,
      captchaToken: captcha.captchaToken,
      captchaAnswer: captcha.captchaAnswer,
    },
  };
}

function validateLogin(payload) {
  const errors = [];
  const email = normalizeEmail(payload.email);
  const password = String(payload.password || "");
  const personalCode = normalizeText(payload.personalCode || payload.platformCode);
  const captcha = validateCaptchaFields(payload, errors);

  if (!isValidEmail(email)) {
    errors.push("Email invalide.");
  }
  if (!password) {
    errors.push("Mot de passe obligatoire.");
  }
  if (!personalCode) {
    errors.push("Code personnel obligatoire.");
  }

  return {
    errors,
    value: {
      email,
      password,
      personalCode,
      captchaToken: captcha.captchaToken,
      captchaAnswer: captcha.captchaAnswer,
    },
  };
}

function validateLoginCodeRequest(payload) {
  const errors = [];
  const email = normalizeEmail(payload.email);
  const password = String(payload.password || "");
  const captcha = validateCaptchaFields(payload, errors);

  if (!isValidEmail(email)) {
    errors.push("Email invalide.");
  }
  if (!password) {
    errors.push("Mot de passe obligatoire.");
  }

  return {
    errors,
    value: {
      email,
      password,
      captchaToken: captcha.captchaToken,
      captchaAnswer: captcha.captchaAnswer,
    },
  };
}



function validateForgotPassword(payload) {
  const errors = [];
  const email = normalizeEmail(payload.email);
  const captcha = validateCaptchaFields(payload, errors);

  if (!isValidEmail(email)) {
    errors.push("Email invalide.");
  }

  return {
    errors,
    value: {
      email,
      captchaToken: captcha.captchaToken,
      captchaAnswer: captcha.captchaAnswer,
    },
  };
}

function validateResetPassword(payload) {
  const errors = [];
  const token = normalizeText(payload.token);
  const password = String(payload.password || "");
  const passwordConfirm = String(payload.passwordConfirm || "");

  if (!token) {
    errors.push("Token de reinitialisation obligatoire.");
  }
  if (password.length < 8) {
    errors.push("Le mot de passe doit contenir au moins 8 caracteres.");
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    errors.push("Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre.");
  }
  if (password !== passwordConfirm) {
    errors.push("La confirmation du mot de passe ne correspond pas.");
  }

  return {
    errors,
    value: { token, password },
  };
}

const REPORT_STATUS_VALUES = new Set([
  "pending",
  "sample_received",
  "processing",
  "validation",
  "ready",
]);

function normalizeReportStatus(value) {
  const status = normalizeText(value)
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (["ready", "pret", "prete", "valide", "validated"].includes(status)) {
    return "ready";
  }
  if (
    [
      "pending",
      "attente",
      "en_attente",
      "registered",
      "cree",
      "created",
      "new",
    ].includes(status)
  ) {
    return "pending";
  }
  if (
    [
      "sample_received",
      "received",
      "preanalytical",
      "pre_analytical",
      "echantillon_recu",
    ].includes(status)
  ) {
    return "sample_received";
  }
  if (["processing", "in_progress", "analyse", "en_cours", "running"].includes(status)) {
    return "processing";
  }
  if (["validation", "technical_validation", "biologiste"].includes(status)) {
    return "validation";
  }
  return null;
}

function isReadyStatus(value) {
  return normalizeReportStatus(value) === "ready";
}

function normalizeLabSection(value) {
  const raw = normalizeText(value)
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (!raw) {
    return "other";
  }
  if (["biochimie", "biochemistry", "chimie", "clinical_chemistry"].includes(raw)) {
    return "biochemistry";
  }
  if (["hematology", "hematologie", "hematology"].includes(raw)) {
    return "hematology";
  }
  if (["microbiology", "microbiologie"].includes(raw)) {
    return "microbiology";
  }
  if (["serology", "serologie"].includes(raw)) {
    return "serology";
  }
  if (["molecular", "molecular_biology", "biologie_moleculaire", "pcr"].includes(raw)) {
    return "molecular";
  }
  if (["immunology", "immunologie"].includes(raw)) {
    return "immunology";
  }
  if (["pathology", "anapath", "anatomo_pathologie"].includes(raw)) {
    return "pathology";
  }
  return "other";
}

function normalizePriority(value) {
  const raw = normalizeText(value)
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (!raw) {
    return "routine";
  }
  if (["routine", "normal", "standard"].includes(raw)) {
    return "routine";
  }
  if (["urgent", "prioritaire"].includes(raw)) {
    return "urgent";
  }
  if (["stat", "critical", "immediate"].includes(raw)) {
    return "stat";
  }
  return "routine";
}

function normalizeSampleType(value) {
  const raw = normalizeText(value)
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (!raw) {
    return "blood";
  }
  if (["blood", "sang", "serum", "plasma"].includes(raw)) {
    return "blood";
  }
  if (["urine", "urinaire"].includes(raw)) {
    return "urine";
  }
  if (["stool", "selles", "feces"].includes(raw)) {
    return "stool";
  }
  if (["swab", "ecouvillon"].includes(raw)) {
    return "swab";
  }
  if (["saliva", "salive"].includes(raw)) {
    return "saliva";
  }
  if (["tissue", "biopsy", "biopsie"].includes(raw)) {
    return "tissue";
  }
  return "other";
}

function normalizePatientActionItems(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeText).filter(Boolean).slice(0, 8);
  }
  const raw = normalizeText(value);
  if (!raw) {
    return [];
  }
  return raw
    .split(/[;\n]/)
    .map(normalizeText)
    .filter(Boolean)
    .slice(0, 8);
}

function normalizeMetrics(rawMetrics) {
  if (!Array.isArray(rawMetrics)) {
    return [];
  }
  return rawMetrics
    .map((metric) => ({
      name: normalizeText(metric.name),
      value: normalizeText(metric.value),
      unit: normalizeText(metric.unit),
      referenceRange: normalizeText(metric.referenceRange),
      method: normalizeText(metric.method),
      interpretation: normalizeText(metric.interpretation),
      criticalLow:
        parseNumericValue(metric.criticalLow) !== null ? parseNumericValue(metric.criticalLow) : null,
      criticalHigh:
        parseNumericValue(metric.criticalHigh) !== null ? parseNumericValue(metric.criticalHigh) : null,
      numericValue:
        parseNumericValue(metric.numericValue) !== null
          ? parseNumericValue(metric.numericValue)
          : parseNumericValue(metric.value),
      flag: inferMetricFlag(metric),
    }))
    .filter((metric) => metric.name && metric.value);
}

function validateCreateReport(payload) {
  const errors = [];
  const patientEmail = normalizeEmail(payload.patientEmail);
  const dossierNumber = normalizeDossierNumber(
    payload.dossierNumber || payload.fileNumber || payload.numeroDossier
  );
  const patientBirthDate = normalizeBirthDate(payload.patientBirthDate || payload.birthDate);
  const analysisName = normalizeText(payload.analysisName);
  const notes = normalizeText(payload.notes);
  const rawStatus = normalizeText(payload.status);
  const normalizedStatus = rawStatus ? normalizeReportStatus(rawStatus) : "pending";
  const reportedAt = normalizeText(payload.reportedAt) || new Date().toISOString();
  const collectedAt = normalizeOptionalIsoDate(payload.collectedAt || payload.sampleCollectedAt);
  const receivedAt = normalizeOptionalIsoDate(payload.receivedAt || payload.sampleReceivedAt);
  const validatedAt = normalizeOptionalIsoDate(payload.validatedAt || payload.technicalValidatedAt);
  const labSection = normalizeLabSection(payload.labSection || payload.department);
  const priority = normalizePriority(payload.priority || payload.urgency);
  const sampleType = normalizeSampleType(payload.sampleType || payload.sample);
  const fastingRequired = normalizeBoolean(payload.fastingRequired, false);
  const fastingConfirmed = normalizeBoolean(payload.fastingConfirmed, false);
  const estimatedTurnaroundHoursRaw = Number(payload.estimatedTurnaroundHours || payload.tatHours || 24);
  const estimatedTurnaroundHours = Number.isFinite(estimatedTurnaroundHoursRaw)
    ? Math.min(240, Math.max(1, Math.round(estimatedTurnaroundHoursRaw)))
    : 24;
  const biologisteName = normalizeText(payload.biologisteName || payload.validatedBy || payload.biologistName);
  const interpretation = normalizeText(payload.interpretation);
  const recommendation = normalizeText(payload.recommendation || payload.patientRecommendation);
  const patientActionItems = normalizePatientActionItems(
    payload.patientActionItems || payload.actions || payload.nextSteps
  );
  const metrics = normalizeMetrics(payload.metrics);
  const pdfBase64 = normalizeText(payload.pdfBase64);

  if (!isValidEmail(patientEmail)) {
    errors.push("patientEmail invalide.");
  }
  if (!isValidDossierNumber(dossierNumber)) {
    errors.push("dossierNumber invalide.");
  }
  if (!patientBirthDate) {
    errors.push("patientBirthDate invalide.");
  }
  if (analysisName.length < 2 || analysisName.length > 120) {
    errors.push("analysisName doit contenir entre 2 et 120 caracteres.");
  }
  if (!isValidDate(reportedAt)) {
    errors.push("reportedAt invalide.");
  }
  if (rawStatus && !normalizedStatus) {
    errors.push(
      "status invalide: utilisez pending, sample_received, processing, validation ou ready."
    );
  }
  if (!REPORT_STATUS_VALUES.has(normalizedStatus || "pending")) {
    errors.push("status invalide.");
  }
  if (normalizedStatus === "ready" && !pdfBase64) {
    errors.push("Le fichier PDF est obligatoire pour publier un rapport pret (status=ready).");
  }
  if (normalizedStatus !== "ready" && pdfBase64) {
    errors.push("Le PDF ne peut etre fourni que pour status=ready.");
  }
  if (biologisteName && biologisteName.length > 120) {
    errors.push("biologisteName trop long (120 caracteres max).");
  }
  if (collectedAt && receivedAt && new Date(receivedAt) < new Date(collectedAt)) {
    errors.push("receivedAt doit etre apres collectedAt.");
  }
  if (validatedAt && new Date(validatedAt) > new Date(reportedAt)) {
    errors.push("validatedAt ne peut pas etre apres reportedAt.");
  }
  if (fastingConfirmed && !fastingRequired) {
    errors.push("fastingConfirmed=true exige fastingRequired=true.");
  }

  return {
    errors,
    value: {
      patientEmail,
      dossierNumber,
      patientBirthDate,
      analysisName,
      notes: notes || null,
      status: normalizedStatus || "pending",
      reportedAt: new Date(reportedAt).toISOString(),
      collectedAt,
      receivedAt,
      validatedAt,
      labSection,
      priority,
      sampleType,
      fastingRequired,
      fastingConfirmed,
      estimatedTurnaroundHours,
      biologisteName: biologisteName || null,
      interpretation: interpretation || null,
      recommendation: recommendation || null,
      patientActionItems,
      metrics,
      pdfBase64: pdfBase64 || null,
    },
  };
}

module.exports = {
  normalizeText,
  normalizeEmail,
  validateRegistration,
  validateLogin,
  validateLoginCodeRequest,
  validateForgotPassword,
  validateResetPassword,
  validateCreateReport,
  normalizeReportStatus,
  isReadyStatus,
  normalizeBirthDate,
  normalizeDossierNumber,
  normalizeLabSection,
  normalizePriority,
  normalizeSampleType,
};
