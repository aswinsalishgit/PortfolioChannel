/* ==========================================================================
   POST /api/auth/login
   Verifies ADMIN_PASSWORD (rate-limited, timing-safe), sets an HttpOnly
   signed session cookie, and returns a CSRF token.
   ========================================================================== */

const { sendJson, readJsonBody } = require("../_lib/http");
const {
  getAdminPassword,
  getSecret,
  safeEqual,
  checkRateLimit,
  recordFailedAttempt,
  clearAttempts,
  createSessionToken,
  buildSessionCookie
} = require("../_lib/auth");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const adminPassword = getAdminPassword();
  const secret = getSecret();
  if (!adminPassword || !secret) {
    return sendJson(res, 500, { error: "Server authentication is not configured." });
  }

  const rate = checkRateLimit(req);
  if (!rate.allowed) {
    return sendJson(res, 429, { error: "Too many login attempts. Try again later." });
  }

  try {
    const body = await readJsonBody(req, 8 * 1024);
    const password = String(body.password || "");

    if (!password || !safeEqual(password, adminPassword)) {
      recordFailedAttempt(rate.ip);
      return sendJson(res, 401, { error: "Invalid password." });
    }

    clearAttempts(rate.ip);
    const { token, csrfToken } = createSessionToken();
    return sendJson(
      res,
      200,
      { authenticated: true, csrfToken },
      { "Set-Cookie": buildSessionCookie(token, false) }
    );
  } catch {
    return sendJson(res, 400, { error: "Invalid login request." });
  }
};
