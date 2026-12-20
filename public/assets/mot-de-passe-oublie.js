const forgotForm = document.getElementById("forgotForm");
const forgotMessage = document.getElementById("forgotMessage");
const captchaLabel = document.getElementById("forgotCaptchaLabel");
const captchaAnswer = document.getElementById("forgotCaptchaAnswer");
const captchaToken = document.getElementById("forgotCaptchaToken");
const captchaRefresh = document.getElementById("forgotCaptchaRefresh");

function showMessage(text, isError = false) {
  forgotMessage.textContent = text;
  forgotMessage.style.color = isError ? "#ffb3b3" : "#d2ffee";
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

async function refreshCaptcha() {
  try {
    const payload = await api("/api/auth/captcha", { method: "GET" });
    captchaToken.value = String(payload.captchaToken || "");
    captchaAnswer.value = "";
    captchaLabel.textContent = String(payload.challenge || "Captcha");
  } catch {
    captchaLabel.textContent = "Captcha indisponible. Reessayez.";
    captchaToken.value = "";
  }
}

captchaRefresh.addEventListener("click", refreshCaptcha);

forgotForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(forgotForm);
  const email = String(form.get("email") || "").trim();
  const body = {
    email,
    captchaToken: String(form.get("captchaToken") || "").trim(),
    captchaAnswer: String(form.get("captchaAnswer") || "").trim(),
  };

  if (!email) {
    showMessage("Email obligatoire.", true);
    return;
  }

  showMessage("Envoi en cours...");
  try {
    const payload = await api("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(body),
    });
    showMessage(payload.message || "Si cet email existe, un lien a ete envoye.");
    forgotForm.reset();
    await refreshCaptcha();
  } catch (error) {
    showMessage(error.message, true);
    await refreshCaptcha();
  }
});

refreshCaptcha();
