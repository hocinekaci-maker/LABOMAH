const jwt = require("jsonwebtoken");
const { jwtSecret } = require("../config");
const { findUserById } = require("../lib/store");

function parseCookies(cookieHeader) {
  const cookie = cookieHeader || "";
  const parts = cookie.split(";").map((part) => part.trim()).filter(Boolean);
  const output = {};
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) {
      continue;
    }
    const key = decodeURIComponent(part.slice(0, idx).trim());
    const value = decodeURIComponent(part.slice(idx + 1).trim());
    output[key] = value;
  }
  return output;
}

function extractToken(req) {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice("Bearer ".length).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies.session || null;
}
         // Vérification à chaque requête protégée
function requireAuth(req, res, next) {
  try {
    const token = extractToken(req); // Extraire le token (cookie ou header)
    if (!token) {
      return res.status(401).json({ error: "Authentification requise." });
    }
    const payload = jwt.verify(token, jwtSecret); // Vérifier l'expiration
    const user = findUserById(payload.sub); // Vérifier que l'utilisateur existe
    if (!user) {
      return res.status(401).json({ error: "Session invalide." });
    }
    if (Number(payload.tv) !== Number(user.tokenVersion || 0)) {
      return res.status(401).json({ error: "Session expiree." }); //  vérifier la version du token
    }
    req.auth = payload; // Injecter les infos dans la requête
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: "Jeton invalide ou expire." });
  }
}

module.exports = { requireAuth };
