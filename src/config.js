const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 4000);
const storageRoot = process.env.STORAGE_ROOT
  ? path.resolve(process.env.STORAGE_ROOT)
  : process.env.VERCEL
    ? "/tmp/labomah"
    : rootDir;

module.exports = {
  port,
  requestBodyLimitMb: Number(process.env.REQUEST_BODY_LIMIT_MB || 25),
  appBaseUrl: process.env.APP_BASE_URL || `http://localhost:${port}`,
  jwtSecret: process.env.JWT_SECRET || "change-this-secret-before-production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "2h",
  sessionMaxAgeMinutes: Number(process.env.SESSION_MAX_AGE_MINUTES || 120),
  resetPasswordTokenMinutes: Number(process.env.RESET_PASSWORD_TOKEN_MINUTES || 30),
  captchaEnabled: String(process.env.CAPTCHA_ENABLED || "false").toLowerCase() === "true",
  captchaTtlSeconds: Number(process.env.CAPTCHA_TTL_SECONDS || 180),
  captchaMaxAttempts: Number(process.env.CAPTCHA_MAX_ATTEMPTS || 3),
  internalApiKey: process.env.INTERNAL_API_KEY || "internal-report-key",
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
  emailFromName: process.env.EMAIL_FROM_NAME || "LABOMAH",
  emailReplyTo: process.env.EMAIL_REPLY_TO || "",
  emailFrom: process.env.EMAIL_FROM || "noreply@laboratoire.local",
  dirs: {
    root: rootDir,
    storageRoot,
    data: path.join(storageRoot, "data"),
    reports: path.join(storageRoot, "reports"),
    public: path.join(rootDir, "public"),
  },
};
