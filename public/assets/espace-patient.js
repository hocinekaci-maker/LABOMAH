const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const messageEl = document.getElementById("authMessage");

const accountCodeStep = document.getElementById("accountCodeStep");
const loginPersonalCode = document.getElementById("loginPersonalCode");
const loginPassword = document.getElementById("loginPassword");
const toggleLoginPassword = document.getElementById("toggleLoginPassword");

const openRegisterBtn = document.getElementById("openRegisterBtn");
const closeRegisterBtn = document.getElementById("closeRegisterBtn");

const loginCaptchaLabel = document.getElementById("loginCaptchaLabel");
const loginCaptchaAnswer = document.getElementById("loginCaptchaAnswer");
const loginCaptchaToken = document.getElementById("loginCaptchaToken");
const loginCaptchaRefresh = document.getElementById("loginCaptchaRefresh");

const registerCaptchaLabel = document.getElementById("registerCaptchaLabel");
const registerCaptchaAnswer = document.getElementById("registerCaptchaAnswer");
const registerCaptchaToken = document.getElementById("registerCaptchaToken");
const registerCaptchaRefresh = document.getElementById("registerCaptchaRefresh");

let codeRequested = false;

async function refreshLoginCaptcha() {
  try {
    const payload = await api("/api/auth/captcha", { method: "GET" });
    if (loginCaptchaToken) loginCaptchaToken.value = String(payload.captchaToken || "");
    if (loginCaptchaAnswer) loginCaptchaAnswer.value = "";
    if (loginCaptchaLabel) loginCaptchaLabel.textContent = String(payload.challenge || "Captcha");
  } catch {
    if (loginCaptchaLabel) loginCaptchaLabel.textContent = "Captcha indisponible. Reessayez.";
    if (loginCaptchaToken) loginCaptchaToken.value = "";
  }
}

async function refreshRegisterCaptcha() {
  try {
    const payload = await api("/api/auth/captcha", { method: "GET" });
    if (registerCaptchaToken) registerCaptchaToken.value = String(payload.captchaToken || "");
    if (registerCaptchaAnswer) registerCaptchaAnswer.value = "";
    if (registerCaptchaLabel) registerCaptchaLabel.textContent = String(payload.challenge || "Captcha");
  } catch {
    if (registerCaptchaLabel) registerCaptchaLabel.textContent = "Captcha indisponible. Reessayez.";
    if (registerCaptchaToken) registerCaptchaToken.value = "";
  }
}

loginCaptchaRefresh?.addEventListener("click", refreshLoginCaptcha);
registerCaptchaRefresh?.addEventListener("click", refreshRegisterCaptcha);

function tt(key, fallback) {
  return window.MA_I18N?.t?.(key) || fallback;
}

function showMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.style.color = isError ? "#ffb3b3" : "#d2ffee";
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
    const details = Array.isArray(payload.details) ? payload.details.join(" ") : "";
    const base = payload.error || `Erreur HTTP ${response.status}`;
    throw new Error(details ? `${base} ${details}` : base);
  }
  return payload;
}

function toggleRegister(show) {
  registerForm.classList.toggle("hidden", !show);
  registerForm.classList.toggle("visible", show);
  openRegisterBtn.classList.toggle("hidden", show);
  if (!show) {
    registerForm.reset();
  }
}

function resetCodeStep() {
  codeRequested = false;
  accountCodeStep.classList.add("hidden");
  loginPersonalCode.value = "";
}
openRegisterBtn.addEventListener("click", () => {
  toggleRegister(true);
  refreshRegisterCaptcha();
});
closeRegisterBtn.addEventListener("click", () => {
  toggleRegister(false);
  refreshLoginCaptcha();
});

toggleLoginPassword?.addEventListener("click", () => {
  if (!loginPassword) return;
  const isHidden = loginPassword.type === "password";
  loginPassword.type = isHidden ? "text" : "password";
  toggleLoginPassword.setAttribute("aria-pressed", isHidden ? "true" : "false");
  toggleLoginPassword.setAttribute(
    "aria-label",
    isHidden ? "Masquer le mot de passe" : "Afficher le mot de passe"
  );
});

loginForm.querySelector('input[name="email"]').addEventListener("input", resetCodeStep);
loginForm.querySelector('input[name="password"]').addEventListener("input", resetCodeStep);

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(registerForm).entries());

  try {
    await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    });
    showMessage(tt("msg_account_created", "Compte cree avec succes. Vous pouvez vous connecter."));
    toggleRegister(false);
    await refreshLoginCaptcha();
  } catch (error) {
    showMessage(error.message, true);
    await refreshRegisterCaptcha();
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(loginForm).entries());

  try {
    if (!codeRequested) {
      await api("/api/auth/login/request-code", {
        method: "POST",
        body: JSON.stringify(body),
      });
      codeRequested = true;
      accountCodeStep.classList.remove("hidden");
      showMessage(tt("msg_code_sent_login", "Code envoye par email. Saisissez-le puis cliquez encore sur Se connecter."));
      loginPersonalCode.focus();
      await refreshLoginCaptcha();
      return;
    }

    await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    });
    window.location.href = "/espace-patient-principal.html";
  } catch (error) {
    showMessage(error.message, true);
    await refreshLoginCaptcha();
  }
});

(async () => {
  toggleRegister(false);
  resetCodeStep();
  await refreshLoginCaptcha();
  try {
    await api("/api/auth/me");
    window.location.href = "/espace-patient-principal.html";
  } catch {
    // Stay on login page.
  }
})();
