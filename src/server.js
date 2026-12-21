require("dotenv").config();

const path = require("path");
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { dirs, port, requestBodyLimitMb } = require("./config");
const { ensureStorage } = require("./lib/store");

const authRoutes = require("./routes/auth.routes");
const reportRoutes = require("./routes/report.routes");
const internalRoutes = require("./routes/internal.routes");

ensureStorage();

const app = express();

app.disable("x-powered-by"); // Cache que le serveur utilise Express, pour que les attaquants ne sachent pas quelle technologie utilisé  
app.use(helmet({ crossOriginResourcePolicy: false,})); 
app.use(express.json({ limit: `${requestBodyLimitMb}mb` }));
app.use(express.urlencoded({ extended: false }));

app.use(
  rateLimit({                    // l'utilisateur peut pas envoyés plus de 100 requetes dans 15 min 
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// ─── Routes API ──────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  return res.json({ status: "ok", now: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/internal", internalRoutes);

// ─── Fichiers statiques (HTML, CSS, JS, images...) ───────────────────────────
app.use(
  express.static(dirs.public, {
    etag: true,
    maxAge: "1h",
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache");
      }
    },
  })
);

// ─── Pages principales ────────────────────────────────────────────────────────

// Page d'accueil → Espace patient (connexion / inscription)
app.get("/", (req, res) => {
  return res.sendFile(path.join(dirs.public, "espace-patient.html"));
});

// Espace patient
app.get("/espace-patient", (req, res) => {
  return res.sendFile(path.join(dirs.public, "espace-patient.html"));
});

// Guide utilisateur / FAQ
app.get("/guide-utilisateur", (req, res) => {
  return res.sendFile(path.join(dirs.public, "guide-utilisateur.html"));
});

// Espace patient principal (tableau de bord et analyses)
app.get("/espace-patient-principal", (req, res) => {
  return res.sendFile(path.join(dirs.public, "espace-patient-principal.html"));
});

// Espace biologiste (saisie et dépôt des rapports)
app.get("/espace-biologiste", (req, res) => {
  return res.sendFile(path.join(dirs.public, "espace-biologiste.html"));
});

// Mot de passe oublié
app.get("/mot-de-passe-oublie", (req, res) => {
  return res.sendFile(path.join(dirs.public, "mot-de-passe-oublie.html"));
});

// Réinitialisation du mot de passe
app.get("/reinitialisation-mot-de-passe", (req, res) => {
  return res.sendFile(path.join(dirs.public, "reinitialisation-mot-de-passe.html"));
});

// ─── Gestion des erreurs API ──────────────────────────────────────────────────
app.use("/api", (req, res) => {
  return res.status(404).json({ error: "Route API introuvable." });
});

app.use((error, req, res, next) => {
  if (error?.type === "entity.too.large" || error?.status === 413) {
    return res.status(413).json({
      error: `PDF trop volumineux. Taille maximale: ${requestBodyLimitMb} Mo.`,
    });
  }
  if (error instanceof SyntaxError && error?.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Corps de requete invalide." });
  }
  console.error("Erreur serveur:", error);
  if (res.headersSent) {
    return next(error);
  }
  return res.status(error.status || 500).json({
    error: error.error || "Erreur interne du serveur.",
  });
});

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Serveur LABOMAH actif sur http://localhost:${port}`);
    console.log(`  → Espace patient     : http://localhost:${port}/espace-patient`);
    console.log(`  → Espace biologiste  : http://localhost:${port}/espace-biologiste`);
    console.log(`  → Guide utilisateur  : http://localhost:${port}/guide-utilisateur`);
  });
}

module.exports = app;
