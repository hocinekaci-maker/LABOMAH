const { randomUUID, randomBytes, createHash } = require("crypto");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");

const {
  jwtSecret,
  jwtExpiresIn,
  sessionMaxAgeMinutes,
  resetPasswordTokenMinutes,
  appBaseUrl,
  captchaEnabled,
} = require("../config");
const {
  addUser,
  appendAudit,
  findUserByEmail,
  findUserByPasswordResetTokenHash,
  updateUser,
} = require("../lib/store");
const { requireAuth } = require("../middleware/auth");
const { createCaptchaChallenge, verifyCaptcha } = require("../lib/captcha");
const { sendPasswordResetEmail, sendLoginAccessCodeEmail } = require("../lib/mailer");
const {
  issueLoginAccessCode,
  verifyLoginAccessCode,
  clearLoginAccessCode,
} = require("../lib/patientAccessCode");
const {
  validateRegistration,
  validateLogin,
  validateLoginCodeRequest,
  validateForgotPassword,
  validateResetPassword,
} = require("../utils/validators");

const router = express.Router();

const authLimiter = rateLimit({          // L'utilisateur peut pas dépasser 8 tentatives dans 30 secondes  
  windowMs: 30 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Trop de tentatives. Reessayez dans 30 secondes.",
  },
});

const forgotPasswordLimiter = rateLimit({  // l'utilisateur peut pas demandé plus de 4 liens de réinitailisation de son mot de passe dans 60 secodes
  windowMs: 60 * 1000,
  max: 4,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Trop de tentatives. Reessayez dans 60 secondes.",
  },
});

const captchaLimiter = rateLimit({
  windowMs: 30 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Trop de demandes captcha. Reessayez dans 30 secondes.",
  },
});

const loginCodeTtlMinutes = Number(process.env.LOGIN_CODE_TTL_MINUTES || 10);
          // Stockage dans un cookie sécurisé
function sessionCookie(token) {
  const maxAgeSeconds = sessionMaxAgeMinutes * 60;
  const parts = [
    `session=${encodeURIComponent(token)}`,
    "HttpOnly", // JavaScript ne peut PAS lire ce cookie (protège contre XSS)
    "Path=/",
    "SameSite=Strict", // Le cookie n'est pas envoyé depuis d'autres sites 
    `Max-Age=${maxAgeSeconds}`, // Expire automatiquement après 2 heures
  ];
  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }
  return parts.join("; ");
}

function clearSessionCookie() {
  const parts = ["session=", "HttpOnly", "Path=/", "SameSite=Strict", "Max-Age=0"];
  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }
  return parts.join("; ");
}
      // Création du JWT (après login réussi) 
function issueSessionForUser(res, user) {
  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      tv: Number(user.tokenVersion || 0),
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );
  res.setHeader("Set-Cookie", sessionCookie(token));
}

function publicUserShape(user) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    birthDate: user.birthDate,
    dossierNumber: user.dossierNumber || null,
    createdAt: user.createdAt,
  };
}

function hashResetToken(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

function clearResetData(user) {
  return {
    ...user,
    passwordResetTokenHash: null,
    passwordResetExpiresAt: null,
  };
}

function ensureCaptchaSolved(value, res, auditMetadata = {}) {
  if (!captchaEnabled) {
    return true;
  }
  const captcha = verifyCaptcha(value.captchaToken, value.captchaAnswer);
  if (captcha.ok) {
    return true;
  }

  appendAudit("auth.captcha_failed", {
    reason: captcha.reason,
    ...auditMetadata,
  });
  res.status(400).json({
    error: "Captcha invalide ou expire. Reessayez.",
  });
  return false;
}

router.get("/captcha", captchaLimiter, (req, res) => {
  const challenge = createCaptchaChallenge();
  return res.json(challenge);
});

router.post("/register", authLimiter, async (req, res) => {
  const { errors, value } = validateRegistration(req.body || {});
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation impossible.", details: errors });
  }

  if (!ensureCaptchaSolved(value, res, { route: "register", email: value.email })) {
    return;
  }

  const existing = findUserByEmail(value.email);
  if (existing) {
    return res.status(409).json({ error: "Un compte existe deja avec cet email." });
  }

  const passwordHash = await bcrypt.hash(value.password, 12);
  const user = addUser({
    id: randomUUID(),
    firstName: value.firstName,
    lastName: value.lastName,
    email: value.email,
    birthDate: value.birthDate,
    passwordHash,
    tokenVersion: 0,
    passwordResetTokenHash: null,
    passwordResetExpiresAt: null,
    personalAccessCodeHash: null,
    personalAccessCodeIssuedAt: null,
    personalAccessCodeExpiresAt: null,
    dossierNumber: null,
    createdAt: new Date().toISOString(),
  });

  appendAudit("patient.registered", {
    patientId: user.id,
    email: user.email,
  });

  return res.status(201).json({
    message: "Compte cree avec succes.",
    patient: publicUserShape(user),
  });
});

router.post("/forgot-password", forgotPasswordLimiter, async (req, res) => {
  const { errors, value } = validateForgotPassword(req.body || {});
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation impossible.", details: errors });
  }

  if (!ensureCaptchaSolved(value, res, { route: "forgot_password", email: value.email })) {
    return;
  }

  const user = findUserByEmail(value.email);
  const genericMessage =
    "Si cet email existe, un lien de reinitialisation a ete envoye.";

  if (!user) {
    appendAudit("auth.password_reset_requested", {
      email: value.email,
      knownUser: false,
    });
    return res.json({ message: genericMessage });
  }

  const resetToken = randomBytes(32).toString("hex");
  const resetTokenHash = hashResetToken(resetToken);
  const expiresAtIso = new Date(
    Date.now() + resetPasswordTokenMinutes * 60 * 1000
  ).toISOString();

  updateUser(user.id, (current) => ({
    ...current,
    passwordResetTokenHash: resetTokenHash,
    passwordResetExpiresAt: expiresAtIso,
  }));

  const resetLink = `${appBaseUrl}/reinitialisation-mot-de-passe.html?token=${encodeURIComponent(resetToken)}`;

  try {
    const emailResult = await sendPasswordResetEmail(user, resetLink, resetPasswordTokenMinutes);
    appendAudit("auth.password_reset_email_sent", {
      patientId: user.id,
      email: user.email,
      mode: emailResult.mode,
      messageId: emailResult.messageId || null,
      previewPath: emailResult.previewPath || null,
    });
  } catch (error) {
    appendAudit("auth.password_reset_email_failed", {
      patientId: user.id,
      email: user.email,
      error: error.message,
    });
  }

  return res.json({ message: genericMessage });
});

router.post("/reset-password", authLimiter, async (req, res) => {
  const { errors, value } = validateResetPassword(req.body || {});
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation impossible.", details: errors });
  }

  const tokenHash = hashResetToken(value.token);
  const user = findUserByPasswordResetTokenHash(tokenHash);
  if (!user) {
    appendAudit("auth.password_reset_failed", { reason: "token_not_found" });
    return res.status(400).json({ error: "Lien invalide ou expire." });
  }

  const expiresAt = new Date(user.passwordResetExpiresAt || "");
  if (!user.passwordResetExpiresAt || Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
    updateUser(user.id, (current) => clearResetData(current));
    appendAudit("auth.password_reset_failed", {
      patientId: user.id,
      email: user.email,
      reason: "token_expired",
    });
    return res.status(400).json({ error: "Lien invalide ou expire." });
  }

  const passwordHash = await bcrypt.hash(value.password, 12);
  updateUser(user.id, (current) => ({
    ...clearResetData(current),
    passwordHash,
    tokenVersion: Number(current.tokenVersion || 0) + 1,
    passwordUpdatedAt: new Date().toISOString(),
  }));

  appendAudit("auth.password_reset_success", {
    patientId: user.id,
    email: user.email,
  });

  return res.json({ message: "Mot de passe mis a jour avec succes." });
});

router.post("/login/request-code", authLimiter, async (req, res) => {
  const { errors, value } = validateLoginCodeRequest(req.body || {});
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation impossible.", details: errors });
  }

  if (!ensureCaptchaSolved(value, res, { route: "login_request_code", email: value.email })) {
    return;
  }

  const user = findUserByEmail(value.email);
  if (!user) {
    appendAudit("auth.login_code_request_failed", {
      email: value.email,
      reason: "user_not_found",
    });
    return res.status(401).json({ error: "Identifiants invalides." });
  }

  const isMatch = await bcrypt.compare(value.password, user.passwordHash);
  if (!isMatch) {
    appendAudit("auth.login_code_request_failed", {
      email: value.email,
      reason: "bad_password",
    });
    return res.status(401).json({ error: "Identifiants invalides." });
  }

  const issued = await issueLoginAccessCode(user.id, loginCodeTtlMinutes);

  try {
    const emailResult = await sendLoginAccessCodeEmail(user, issued.code, loginCodeTtlMinutes);
    appendAudit("auth.login_code_sent", {
      patientId: user.id,
      email: user.email,
      mode: emailResult.mode,
      messageId: emailResult.messageId || null,
      previewPath: emailResult.previewPath || null,
      expiresAt: issued.expiresAt,
    });
  } catch (error) {
    clearLoginAccessCode(user.id);
    appendAudit("auth.login_code_send_failed", {
      patientId: user.id,
      email: user.email,
      error: error.message,
    });
    return res.status(500).json({ error: "Impossible d'envoyer le code pour le moment." });
  }

  return res.json({
    message: `Code envoye par email. Il expire dans ${loginCodeTtlMinutes} minutes.`,
  });
});

router.post("/login", authLimiter, async (req, res) => {
  const { errors, value } = validateLogin(req.body || {});
  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation impossible.", details: errors });
  }

  if (!ensureCaptchaSolved(value, res, { route: "login", email: value.email })) {
    return;
  }

  const user = findUserByEmail(value.email);
  if (!user) {
    appendAudit("auth.login_failed", { email: value.email, reason: "user_not_found" });
    return res.status(401).json({ error: "Identifiants invalides." });
  }

  const isMatch = await bcrypt.compare(value.password, user.passwordHash);
  if (!isMatch) {
    appendAudit("auth.login_failed", { email: value.email, reason: "bad_password" });
    return res.status(401).json({ error: "Identifiants invalides." });
  }

  const codeCheck = await verifyLoginAccessCode(user, value.personalCode);
  if (!codeCheck.ok) {
    appendAudit("auth.login_failed", { email: value.email, reason: codeCheck.reason });
    return res.status(401).json({ error: "Code invalide ou expire. Demandez un nouveau code." });
  }

  clearLoginAccessCode(user.id);
  issueSessionForUser(res, user);
  appendAudit("auth.login_success", { patientId: user.id, email: user.email });

  return res.json({
    message: "Connexion reussie.",
    patient: publicUserShape(user),
  });
});

router.post("/logout", requireAuth, (req, res) => {
  updateUser(req.user.id, (current) => ({
    ...current,
    tokenVersion: Number(current.tokenVersion || 0) + 1,
    personalAccessCodeHash: null,
    personalAccessCodeIssuedAt: null,
    personalAccessCodeExpiresAt: null,
  }));
  res.setHeader("Set-Cookie", clearSessionCookie());
  appendAudit("auth.logout", { patientId: req.user.id, email: req.user.email });
  return res.json({ message: "Session fermee." });
});

router.get("/me", requireAuth, (req, res) => {
  return res.json({ patient: publicUserShape(req.user) });
});

module.exports = router;
