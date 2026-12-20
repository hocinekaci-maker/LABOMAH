const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { dirs } = require("../config");

const files = {
  users: path.join(dirs.data, "users.json"),
  reports: path.join(dirs.data, "reports.json"),
  audit: path.join(dirs.data, "audit.json"),
};

function ensureFile(filePath, fallbackValue) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallbackValue, null, 2), "utf-8");
  }
}

function ensureStorage() {
  fs.mkdirSync(dirs.data, { recursive: true });
  fs.mkdirSync(dirs.reports, { recursive: true });
  ensureFile(files.users, []);
  ensureFile(files.reports, []);
  ensureFile(files.audit, []);
}

function readJson(filePath) {
  const raw = fs.readFileSync(filePath, "utf-8");
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeJson(filePath, value) {
  const tempPath = `${filePath}.${randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(value, null, 2), "utf-8");
  fs.renameSync(tempPath, filePath);
}

function getUsers() {
  return readJson(files.users);
}

function saveUsers(users) {
  writeJson(files.users, users);
}

function normalizeDossier(value) {
  return String(value || "").trim().toUpperCase().replace(/\s+/g, "");
}

function normalizeBirthDate(value) {
  const raw = String(value || "").trim();
  if (!raw) {
    return "";
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  return parsed.toISOString().slice(0, 10);
}

function findUserByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  return getUsers().find((user) => user.email === normalized) || null;
}

function findUserById(userId) {
  return getUsers().find((user) => user.id === userId) || null;
}

function findUserByDossierAndBirthDate(dossierNumber, birthDate) {
  const normalizedDossier = normalizeDossier(dossierNumber);
  const normalizedBirthDate = normalizeBirthDate(birthDate);
  return (
    getUsers().find(
      (user) =>
        normalizeDossier(user.dossierNumber) === normalizedDossier &&
        normalizeBirthDate(user.birthDate) === normalizedBirthDate
    ) || null
  );
}

function findUserByDossier(dossierNumber) {
  const normalizedDossier = normalizeDossier(dossierNumber);
  if (!normalizedDossier) {
    return null;
  }
  return (
    getUsers().find(
      (user) => normalizeDossier(user.dossierNumber) === normalizedDossier
    ) || null
  );
}


function findUserByPasswordResetTokenHash(tokenHash) {
  return getUsers().find((user) => user.passwordResetTokenHash === tokenHash) || null;
}

function addUser(user) {
  const users = getUsers();
  users.push(user);
  saveUsers(users);
  return user;
}

function updateUser(userId, updater) {
  const users = getUsers();
  const idx = users.findIndex((user) => user.id === userId);
  if (idx === -1) {
    return null;
  }
  const nextValue = updater({ ...users[idx] });
  users[idx] = nextValue;
  saveUsers(users);
  return nextValue;
}

function getReports() {
  return readJson(files.reports);
}

function saveReports(reports) {
  writeJson(files.reports, reports);
}

function addReport(report) {
  const reports = getReports();
  reports.push(report);
  saveReports(reports);
  return report;
}

function findReportById(reportId) {
  return getReports().find((report) => report.id === reportId) || null;
}

function updateReport(reportId, updater) {
  const reports = getReports();
  const idx = reports.findIndex((report) => report.id === reportId);
  if (idx === -1) {
    return null;
  }
  const nextValue = updater({ ...reports[idx] });
  reports[idx] = nextValue;
  saveReports(reports);
  return nextValue;
}

function getReportsByPatient(patientId) {
  return getReports().filter((report) => report.patientId === patientId);
}

function appendAudit(event, metadata = {}) {
  const audit = readJson(files.audit);
  audit.push({
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    event,
    ...metadata,
  });
  writeJson(files.audit, audit);
}

module.exports = {
  ensureStorage,
  getUsers,
  saveUsers,
  findUserByEmail,
  findUserById,
  findUserByDossierAndBirthDate,
  findUserByDossier,
  findUserByPasswordResetTokenHash,
  addUser,
  updateUser,
  getReports,
  saveReports,
  addReport,
  findReportById,
  updateReport,
  getReportsByPatient,
  appendAudit,
};
