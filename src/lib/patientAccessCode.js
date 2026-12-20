const bcrypt = require("bcryptjs");
const { randomInt } = require("crypto");
const { updateUser } = require("./store");

const LOGIN_CODE_LENGTH = 6;
const LOGIN_CODE_MINUTES_DEFAULT = 10;
      //Génération du code de 6 chiffres
function generateLoginCode(length = LOGIN_CODE_LENGTH) {
  let code = "";
  for (let index = 0; index < length; index += 1) {
    code += String(randomInt(0, 10));
  }
  return code;
}
     // stockage sécurisé du code 
async function issueLoginAccessCode(userId, ttlMinutes = LOGIN_CODE_MINUTES_DEFAULT) {
  const code = generateLoginCode();
  const codeHash = await bcrypt.hash(code, 10); // hachage du code MFA 
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

  updateUser(userId, (current) => ({
    ...current,
    personalAccessCodeHash: codeHash,
    personalAccessCodeIssuedAt: now,
    personalAccessCodeExpiresAt: expiresAt,
  }));

  return { code, issuedAt: now, expiresAt };
}
     // vérification de l'expiration du code 
async function verifyLoginAccessCode(user, providedCode) {
  const hash = String(user?.personalAccessCodeHash || "");
  if (!hash) {
    return { ok: false, reason: "missing" };
  }

  const expiresAt = new Date(String(user?.personalAccessCodeExpiresAt || ""));
  if (
    !user?.personalAccessCodeExpiresAt ||
    Number.isNaN(expiresAt.getTime()) ||
    expiresAt <= new Date()
  ) {
    return { ok: false, reason: "expired" };
  }

  const normalized = String(providedCode || "").trim();
  if (!normalized) {
    return { ok: false, reason: "empty" };
  }

  const match = await bcrypt.compare(normalized, hash);
  return { ok: match, reason: match ? "ok" : "bad_code" };
}
   // destruction du code après son utilisation 
function clearLoginAccessCode(userId) {
  return updateUser(userId, (current) => ({
    ...current,
    personalAccessCodeHash: null,
    personalAccessCodeIssuedAt: null,
    personalAccessCodeExpiresAt: null,
  }));
}

module.exports = {
  issueLoginAccessCode,
  verifyLoginAccessCode,
  clearLoginAccessCode,
};
