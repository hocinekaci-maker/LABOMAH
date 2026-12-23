# LABOMAH — Portail Patient & Espace Biologiste Sécurisé

> **Application web de gestion et de consultation sécurisée de bilans d'analyses médicales**, développée dans le cadre d'un Projet de Fin d'Études (PFE — Groupe 2).

🌐 **Site déployé** : [labomah.vercel.app](https://labomah.vercel.app)

---

## 1. Objectifs du projet

- **Portail Patient** : permettre aux patients de consulter et télécharger leurs résultats d'analyses médicales au format PDF de manière sécurisée (via compte ou code d'accès patient).
- **Espace Biologiste** : offrir aux biologistes une interface dédiée pour gérer les dossiers, valider les rapports et suivre le workflow de mise à disposition des résultats.
- **Sécurité & Traçabilité** : protéger l'accès aux données sensibles grâce à l'authentification JWT, au hachage des mots de passe, à la limitation de débit (*rate limiting*), à la protection des en-têtes HTTP et à un journal d'audit.

---

## 2. Technologies utilisées

### Backend
- **Node.js** & **Express 5** (serveur web et API REST)
- **JSON Web Tokens (`jsonwebtoken`)** (authentification stateless)
- **bcryptjs** (hachage sécurisé des mots de passe)
- **Helmet** & **express-rate-limit** (sécurité HTTP et protection contre les attaques par force brute)
- **PDFKit** (génération dynamique des comptes rendus PDF)
- **Nodemailer** (envoi d'e-mails pour la réinitialisation de mot de passe et les notifications)
- **dotenv** (gestion des variables d'environnement)

### Frontend
- **HTML5 / CSS3 / JavaScript (Vanilla)** (interfaces multi-espaces : Patient, Biologiste, Guide utilisateur, Support multilingue)

### Déploiement
- **Vercel** (`@vercel/node` via `vercel.json`)

---

## 3. Architecture du projet

```text
LABOMAH/
├── data/                         # Stockage JSON (utilisateurs, rapports, journal d'audit)
├── public/                       # Interface frontend statique
│   ├── assets/                   # Feuilles de style, scripts JS et ressources graphiques
│   ├── espace-patient.html       # Connexion / accès patient
│   ├── espace-patient-principal.html
│   ├── espace-biologiste.html    # Interface de gestion biologiste
│   ├── mot-de-passe-oublie.html
│   ├── reinitialisation-mot-de-passe.html
│   └── guide-utilisateur.html
├── src/
│   ├── config.js                 # Configuration globale et variables d'environnement
│   ├── server.js                 # Point d'entrée Express
│   ├── lib/                      # Modules utilitaires (PDF, mailer, captcha, store, codes d'accès)
│   ├── middleware/               # Middleware d'authentification JWT
│   ├── routes/                   # Routes API (auth, reports, internal)
│   ├── services/                 # Logique métier (workflow des rapports, intake)
│   ├── scripts/seedDemo.js       # Script d'initialisation des données de démonstration
│   └── utils/validators.js       # Validation des entrées
├── package.json
└── vercel.json                   # Configuration du déploiement Vercel
```

---

## 4. Installation et lancement en local

### Prérequis
- **Node.js** (v18+ recommandé) et **npm**

### Étapes

1. **Cloner le dépôt et installer les dépendances** :
   ```bash
   git clone https://github.com/hocinekaci-maker/LABOMAH.git
   cd LABOMAH
   npm install
   ```

2. **Configurer les variables d'environnement** :
   Créer un fichier `.env` à la racine du projet avec les variables nécessaires (port, secret JWT, configuration SMTP pour Nodemailer, etc.).

3. **Initialiser les données de démonstration (optionnel)** :
   ```bash
   npm run seed
   ```

4. **Lancer le serveur** :
   ```bash
   npm start
   ```

---

## 5. Auteur

- **PFE Groupe 2** — [hocinekaci-maker](https://github.com/hocinekaci-maker)
