const { createHash, randomBytes, randomInt, randomUUID } = require("crypto");
const { captchaTtlSeconds, captchaMaxAttempts } = require("../config");

const challenges = new Map();
const maxCaptchaCacheSize = 1000;

function toHash(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

function nowMs() {
  return Date.now();
}

function pruneExpiredChallenges() {
  const now = nowMs();
  for (const [id, challenge] of challenges.entries()) {
    if (challenge.expiresAt <= now) {
      challenges.delete(id);
    }
  }
}

function generateMathChallenge() {
  const operator = randomInt(0, 2) === 0 ? "-" : "+";
  let left = randomInt(3, 13);
  let right = randomInt(1, 10);
  if (operator === "-" && right > left) {
    [left, right] = [right, left];
  }
  const answer = operator === "+" ? left + right : left - right;
  return {
    question: `Combien font ${left} ${operator} ${right} ?`,
    answer: String(answer),
  };
}

function createCaptchaChallenge() {
  pruneExpiredChallenges();

  if (challenges.size >= maxCaptchaCacheSize) {
    const toDrop = challenges.size - maxCaptchaCacheSize + 1;
    let dropped = 0;
    for (const [id] of challenges) {
      challenges.delete(id);
      dropped += 1;
      if (dropped >= toDrop) {
        break;
      }
    }
  }

  const { question, answer } = generateMathChallenge();
  const challengeId = randomUUID();
  const secret = randomBytes(16).toString("hex");
  const token = `${challengeId}.${secret}`;

  challenges.set(challengeId, {
    secretHash: toHash(secret),
    answerHash: toHash(`${answer}:${secret}`),
    attempts: 0,
    expiresAt: nowMs() + captchaTtlSeconds * 1000,
  });

  return {
    captchaToken: token,
    challenge: question,
    expiresInSeconds: captchaTtlSeconds,
  };
}

function verifyCaptcha(captchaToken, captchaAnswer) {
  pruneExpiredChallenges();

  const token = String(captchaToken || "").trim();
  const answer = String(captchaAnswer || "").trim();
  if (!token || !answer) {
    return { ok: false, reason: "missing" };
  }

  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0) {
    return { ok: false, reason: "bad_format" };
  }

  const challengeId = token.slice(0, dotIndex);
  const secret = token.slice(dotIndex + 1);
  const challenge = challenges.get(challengeId);
  if (!challenge) {
    return { ok: false, reason: "unknown" };
  }

  if (challenge.expiresAt <= nowMs()) {
    challenges.delete(challengeId);
    return { ok: false, reason: "expired" };
  }

  challenge.attempts += 1;
  if (challenge.attempts > captchaMaxAttempts) {
    challenges.delete(challengeId);
    return { ok: false, reason: "too_many_attempts" };
  }

  const secretHash = toHash(secret);
  if (secretHash !== challenge.secretHash) {
    challenges.delete(challengeId);
    return { ok: false, reason: "token_tampered" };
  }

  const candidateAnswerHash = toHash(`${answer}:${secret}`);
  if (candidateAnswerHash !== challenge.answerHash) {
    if (challenge.attempts >= captchaMaxAttempts) {
      challenges.delete(challengeId);
    } else {
      challenges.set(challengeId, challenge);
    }
    return { ok: false, reason: "wrong_answer" };
  }

  challenges.delete(challengeId);
  return { ok: true };
}

module.exports = {
  createCaptchaChallenge,
  verifyCaptcha,
};
