const resetForm = document.getElementById("resetForm");
const resetMessage = document.getElementById("resetMessage");
const submitButton = resetForm.querySelector('button[type="submit"]');

function showMessage(text, isError = false) {
  resetMessage.textContent = text;
  resetMessage.style.color = isError ? "#b6482f" : "#1b8f6a";
}

function getTokenFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return String(params.get("token") || "").trim();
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
    const details = Array.isArray(payload.details) ? ` ${payload.details.join(" ")}` : "";
    throw new Error(`${payload.error || `Erreur HTTP ${response.status}`}${details}`);
  }
  return payload;
}

const token = getTokenFromUrl();
if (!token) {
  showMessage("Lien invalide: token manquant.", true);
  submitButton.disabled = true;
}

resetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!token) {
    showMessage("Lien invalide: token manquant.", true);
    return;
  }

  const form = new FormData(resetForm);
  const body = {
    token,
    password: String(form.get("password") || ""),
    passwordConfirm: String(form.get("passwordConfirm") || ""),
  };

  try {
    showMessage("Mise a jour en cours...");
    const payload = await api("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(body),
    });
    showMessage(payload.message || "Mot de passe mis a jour.");
    resetForm.reset();
    submitButton.disabled = true;
    setTimeout(() => {
      window.location.href = "/espace-patient.html";
    }, 1800);
  } catch (error) {
    showMessage(error.message, true);
  }
});
