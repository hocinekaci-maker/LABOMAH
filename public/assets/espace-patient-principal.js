const portalMessage = document.getElementById("portalMessage");

const kpiTotal = document.getElementById("kpiTotal");
const kpiReady = document.getElementById("kpiReady");
const kpiProgress = document.getElementById("kpiProgress");

const fromFilter = document.getElementById("fromFilter");
const toFilter = document.getElementById("toFilter");
const sectionFilter = document.getElementById("sectionFilter");
const searchFilter = document.getElementById("searchFilter");

const applyFiltersBtn = document.getElementById("applyFiltersBtn");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const logoutBtn = document.getElementById("logoutBtn");

const profileAvatar = document.getElementById("profileAvatar");
const profileName = document.getElementById("profileName");
const profileDossier = document.getElementById("profileDossier");
const profileEmail = document.getElementById("profileEmail");
const profileBirthDate = document.getElementById("profileBirthDate");
const profileAge = document.getElementById("profileAge");

const reportsList = document.getElementById("reportsList");
const resultCountBadge = document.getElementById("resultCountBadge");

const state = {
  reports: [],
};

function showMessage(text, isError = false) {
  portalMessage.textContent = text;
  portalMessage.style.color = isError ? "#ffd4d4" : "#d9eef8";
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Erreur HTTP ${response.status}`);
  }
  return payload;
}

function formatDate(value, withTime = false) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("fr-FR", withTime ? undefined : { dateStyle: "medium" });
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderDashboard(dashboard) {
  const data = dashboard || {
    total: 0,
    ready: 0,
    inProgress: 0,
  };
  kpiTotal.textContent = String(data.total || 0);
  kpiReady.textContent = String(data.ready || 0);
  kpiProgress.textContent = String(data.inProgress || 0);
}

function renderReportsList() {
  reportsList.innerHTML = "";

  if (!state.reports.length) {
    const empty = document.createElement("div");
    empty.className = "empty-detail";
    empty.textContent = "Aucune analyse trouvée pour ces filtres.";
    reportsList.appendChild(empty);
    resultCountBadge.textContent = "0 analyse";
    return;
  }

  resultCountBadge.textContent = `${state.reports.length} analyse(s)`;

  for (const report of state.reports) {
    const item = document.createElement("article");
    const isReady = report.status === "ready";
    const statusName = isReady ? "ready" : "pending";
    item.className = `report-item report-status-${statusName}`;
    item.setAttribute("data-id", report.id);

    const simplifiedStatusLabel = isReady ? "Prêt" : "En attente";
    const simplifiedStatusClass = isReady ? "status-ready" : "status-pending";

    let pdfActions = "";
    if (isReady && report.hasPdf) {
      pdfActions = `
        <div class="report-actions">
          <a class="pdf-action-btn open-btn" href="/api/reports/${report.id}/pdf" target="_blank" onclick="event.stopPropagation()" title="Ouvrir le rapport PDF">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
            Ouvrir PDF
          </a>
          <a class="pdf-action-btn download-btn" href="/api/reports/${report.id}/pdf" download onclick="event.stopPropagation()" title="Télécharger le rapport PDF">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            Télécharger
          </a>
        </div>
      `;
    }

    item.innerHTML = `
      <div class="report-item-content">
        <div class="report-item-info">
          <div class="report-item-header">
            <h3>${escapeHtml(report.analysisName)}</h3>
            <span class="pill ${simplifiedStatusClass}">${simplifiedStatusLabel}</span>
          </div>
          <div class="report-meta-row">
            <span class="report-date">Rapporté le : <strong>${formatDate(report.reportedAt, true)}</strong></span>
            <span class="pill section-pill">${escapeHtml(report.labSectionLabel)}</span>
          </div>
        </div>
        ${pdfActions}
      </div>
    `;

    reportsList.appendChild(item);
  }
}

function getFilters() {
  return {
    from: fromFilter.value,
    to: toFilter.value,
    section: sectionFilter.value,
    q: searchFilter.value.trim(),
  };
}

function toQuery(params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  return query.toString();
}

async function loadReports() {
  const query = toQuery(getFilters());

  try {
    const payload = await api(`/api/reports${query ? `?${query}` : ""}`);
    state.reports = Array.isArray(payload.reports) ? payload.reports : [];
    renderDashboard(payload.dashboard?.filtered || payload.dashboard?.all || null);

    renderReportsList();

    showMessage(`${state.reports.length} rapport(s) affiché(s).`);
  } catch (error) {
    showMessage(error.message, true);
  }
}

function calculateAge(birthDateString) {
  if (!birthDateString) return "-";
  const birthDate = new Date(birthDateString);
  if (Number.isNaN(birthDate.getTime())) return "-";
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return `${age} ans`;
}

applyFiltersBtn.addEventListener("click", loadReports);

// Toggle search/filter panel
const toggleSearchBtn = document.getElementById("toggleSearchBtn");
const filtersPanel = document.getElementById("filtersPanel");

toggleSearchBtn.addEventListener("click", () => {
  const isExpanded = toggleSearchBtn.getAttribute("aria-expanded") === "true";
  toggleSearchBtn.setAttribute("aria-expanded", String(!isExpanded));
  filtersPanel.setAttribute("aria-hidden", String(isExpanded));
  if (isExpanded) {
    filtersPanel.classList.add("filters-collapsed");
    filtersPanel.classList.remove("filters-open");
  } else {
    filtersPanel.classList.remove("filters-collapsed");
    filtersPanel.classList.add("filters-open");
  }
});

resetFiltersBtn.addEventListener("click", async () => {
  fromFilter.value = "";
  toFilter.value = "";
  sectionFilter.value = "";
  searchFilter.value = "";
  await loadReports();
});

logoutBtn.addEventListener("click", async () => {
  try {
    await api("/api/auth/logout", { method: "POST" });
  } finally {
    window.location.href = "/espace-patient.html";
  }
});

(async () => {
  try {
    const payload = await api("/api/auth/me");
    const patient = payload.patient;
    
    // Remplir les informations du profil patient
    const firstName = patient.firstName || "";
    const lastName = patient.lastName || "";
    profileName.textContent = `${firstName} ${lastName}`;
    profileDossier.textContent = patient.dossierNumber || "Non attribué";
    profileEmail.textContent = patient.email || "-";
    
    if (patient.birthDate) {
      profileBirthDate.textContent = formatDate(patient.birthDate);
      profileAge.textContent = calculateAge(patient.birthDate);
    } else {
      profileBirthDate.textContent = "-";
      profileAge.textContent = "-";
    }
    
    // Générer l'avatar à partir des initiales
    const initials = ((firstName[0] || "") + (lastName[0] || "")).toUpperCase();
    profileAvatar.textContent = initials || "?";
    
    await loadReports();
  } catch (error) {
    console.error("Erreur d'initialisation du portail:", error);
    window.location.href = "/espace-patient.html";
  }
})();
