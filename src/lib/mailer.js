const { randomUUID } = require("crypto");
const nodemailer = require("nodemailer");
const { appBaseUrl, emailFrom, emailFromName, emailReplyTo, smtp } = require("../config");

const hasSmtpConfig = Boolean(smtp.host && smtp.user && smtp.pass);

const transport = hasSmtpConfig
  ? nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
    })
  : nodemailer.createTransport({ jsonTransport: true });

function normalizeAddress(value) {
  return String(value || "").trim().toLowerCase();
}

function isLocalhostUrl(url) {
  return /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(String(url || ""));
}

function extractDomainFromAddress(address) {
  const normalized = normalizeAddress(address);
  const at = normalized.lastIndexOf("@");
  if (at === -1) {
    return null;
  }
  return normalized.slice(at + 1) || null;
}

function buildFromAddress() {
  const fromAddress = normalizeAddress(emailFrom) || normalizeAddress(smtp.user) || "noreply@laboratoire.local";
  if (!emailFromName) {
    return fromAddress;
  }
  return `"${String(emailFromName).replace(/"/g, "")}" <${fromAddress}>`;
}

function buildCommonMailOptions(to) {
  const fromAddress = normalizeAddress(emailFrom) || normalizeAddress(smtp.user) || "noreply@laboratoire.local";
  const senderDomain = extractDomainFromAddress(fromAddress) || "local";
  const envelopeFrom = normalizeAddress(smtp.user) || fromAddress;

  return {
    from: buildFromAddress(),
    ...(emailReplyTo ? { replyTo: emailReplyTo } : {}),
    to,
    envelope: {
      from: envelopeFrom,
      to,
    },
    messageId: `<${randomUUID()}@${senderDomain}>`,
    headers: {
      "X-Mailer": "PFE-Groupe2-Portail-Patient",
      "X-Auto-Response-Suppress": "OOF, AutoReply",
    },
  };
}

function metricAlertSummary(metrics) {
  const source = Array.isArray(metrics) ? metrics : [];
  let abnormal = 0;
  let critical = 0;
  for (const metric of source) {
    const flag = String(metric?.flag || "normal").toLowerCase();
    if (["low", "high", "critical_low", "critical_high"].includes(flag)) {
      abnormal += 1;
    }
    if (["critical_low", "critical_high"].includes(flag)) {
      critical += 1;
    }
  }
  return { abnormal, critical };
}

async function sendResultReadyEmail(patient, report) {
  const portalLink = `${appBaseUrl}/espace-patient-principal.html`;
  const dossierLine = report.dossierNumber
    ? `Numero de dossier: ${report.dossierNumber}`
    : "Numero de dossier: voir votre recu laboratoire";
  const alerts = metricAlertSummary(report.metrics);
  const alertLine =
    alerts.abnormal > 0
      ? `Mesures hors intervalle: ${alerts.abnormal}${alerts.critical > 0 ? ` (${alerts.critical} critiques)` : ""}.`
      : "Aucune mesure hors intervalle detectee.";
  const subject = "Resultat d'analyse disponible";
  const text = [
    `Bonjour ${patient.firstName} ${patient.lastName},`,
    "",
    `Votre analyse "${report.analysisName}" est prete et disponible.`,
    dossierLine,
    alertLine,
    "Connectez-vous au portail patient pour la consulter et la telecharger en PDF.",
    `Lien du portail: ${portalLink}`,
    "",
    "Vous pouvez vous connecter de deux facons :",
    "1) Email + mot de passe",
    "2) Numero de dossier + date de naissance + code temporaire",
    "Le code temporaire est envoye automatiquement sur demande de connexion.",
    "Si vous n'etes pas a l'origine de cette demande, contactez le laboratoire.",
    "",
    "Cordialement,",
    "LABOMAH",
  ].join("\n");

  const html = `
    <p>Bonjour ${patient.firstName} ${patient.lastName},</p>
    <p>Votre analyse <strong>${report.analysisName}</strong> est prete et disponible.</p>
    <p><strong>${dossierLine}</strong></p>
    <p>${alertLine}</p>
    <p>Connectez-vous au portail patient pour la consulter et la telecharger en PDF.</p>
    <p><a href="${portalLink}">Acceder au portail patient</a></p>
    <p>Vous pouvez vous connecter avec email+mot de passe, ou avec numero de dossier + date de naissance + code temporaire.</p>
    <p>Le code temporaire est envoye automatiquement sur demande de connexion.</p>
    <p>Si vous n'etes pas a l'origine de cette demande, contactez le laboratoire.</p>
    <p>Cordialement,<br/>LABOMAH</p>
  `;

  const info = await transport.sendMail({
    ...buildCommonMailOptions(patient.email),
    subject,
    text,
    html,
  });

  return { mode: "smtp", messageId: info.messageId || null };
}
    // L'envoi automatique du code MFA
async function sendLoginAccessCodeEmail(patient, code, expiresMinutes) {
  const subject = "Code de connexion patient";
  const text = [
    `Bonjour ${patient.firstName} ${patient.lastName},`,
    "",
    "Voici votre code de connexion temporaire:",
    `${code}`,
    "",
    `Ce code expire dans ${expiresMinutes} minutes.`,
    "Il sera reinitialise a la deconnexion.",
    "",
    "Cordialement,",
    "LABOMAH",
  ].join("\n");

  const html = `
    <p>Bonjour ${patient.firstName} ${patient.lastName},</p>
    <p>Voici votre code de connexion temporaire:</p>
    <p style="font-size: 22px; font-weight: 700; letter-spacing: 2px; margin: 8px 0 16px 0;">
      ${code}
    </p>
    <p>Ce code expire dans <strong>${expiresMinutes} minutes</strong>.</p>
    <p>Il sera reinitialise a la deconnexion.</p>
    <p>Cordialement,<br/>LABOMAH</p>
  `;

  const info = await transport.sendMail({
    ...buildCommonMailOptions(patient.email),
    subject,
    text,
    html,
  });

  return { mode: "smtp", messageId: info.messageId || null };
}

async function sendPasswordResetEmail(patient, resetLink, expiresMinutes) {
  const subject = "Lien de reinitialisation de mot de passe";
  const text = [
    `Bonjour ${patient.firstName} ${patient.lastName},`,
    "",
    "Vous avez demande la reinitialisation de votre mot de passe.",
    `Ce lien est valable ${expiresMinutes} minutes:`,
    resetLink,
    "",
    "Si vous n'etes pas a l'origine de cette demande, ignorez cet email.",
    "",
    "Cordialement,",
    "LABOMAH",
  ].join("\n");

  const html = `
    <p>Bonjour ${patient.firstName} ${patient.lastName},</p>
    <p>Vous avez demande la reinitialisation de votre mot de passe.</p>
    <p>Ce lien est valable <strong>${expiresMinutes} minutes</strong>.</p>
    <p><a href="${resetLink}">Changer mon mot de passe</a></p>
    <p>Si vous n'etes pas a l'origine de cette demande, ignorez cet email.</p>
    <p>Cordialement,<br/>LABOMAH</p>
  `;

  const info = await transport.sendMail({
    ...buildCommonMailOptions(patient.email),
    subject,
    text,
    html,
  });

  return { mode: "smtp", messageId: info.messageId || null };
}

function getDeliverabilityHints() {
  const hints = [];
  if (!hasSmtpConfig) {
    hints.push("SMTP incomplet.");
  }
  if (isLocalhostUrl(appBaseUrl)) {
    hints.push("APP_BASE_URL est localhost: les liens dans l'email paraissent non fiables.");
  }
  const smtpDomain = extractDomainFromAddress(smtp.user);
  const fromDomain = extractDomainFromAddress(emailFrom);
  if (smtpDomain && fromDomain && smtpDomain !== fromDomain) {
    hints.push("Domaine SMTP_USER et EMAIL_FROM differents: risque de mauvaise authentification.");
  }
  return hints;
}

module.exports = {
  sendResultReadyEmail,
  sendPasswordResetEmail,
  sendLoginAccessCodeEmail,
  getDeliverabilityHints,
};

