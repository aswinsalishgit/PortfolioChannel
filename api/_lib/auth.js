/* ==========================================================================
   Authentication, Session Cookies, CSRF & Rate Limiting
   Uses Node's built-in crypto module (HMAC-SHA256 + timingSafeEqual).
   ========================================================================== */

const crypto = require("crypto");
const { parseCookies, sendJson } = require("./http");

const SESSION_COOKIE_NAME = "pc_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

// In-memory rate limit store (per serverless instance)
const loginAttempts = new Map();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function getSecret() {
  return process.env.SESSION_SECRET || "";
}

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || "";
}

/**
 * Compares two strings in constant time without leaking length.
 * Both inputs are hashed with SHA-256 first so buffers are always 32 bytes.
 */
function safeEqual(a, b) {
  const hashA = crypto.createHash("sha256").update(String(a)).digest();
  const hashB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Checks per-IP login rate limiting.
 */
function checkRateLimit(req) {
  const ip =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  const now = Date.now();
  const record = loginAttempts.get(ip);

  if (!record || now - record.firstAttempt > WINDOW_MS) {
    loginAttempts.set(ip, { count: 0, firstAttempt: now });
    return { allowed: true, ip };
  }

  if (record.count >= MAX_ATTEMPTS) {
    return { allowed: false, ip };
  }

  return { allowed: true, ip };
}

function recordFailedAttempt(ip) {
  const record = loginAttempts.get(ip);
  if (record) record.count += 1;
}

function clearAttempts(ip) {
  loginAttempts.delete(ip);
}

/**
 * Signs a session payload containing expiration and a per-session CSRF token.
 */
function createSessionToken() {
  const secret = getSecret();
  if (!secret) throw new Error("SESSION_SECRET is not configured.");

  const payload = {
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    csrf: crypto.randomBytes(24).toString("hex")
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  return {
    token: `${encoded}.${signature}`,
    csrfToken: payload.csrf
  };
}

/**
 * Verifies the signed session cookie and returns the decoded payload or null.
 */
function verifySession(req) {
  const secret = getSecret();
  if (!secret) return null;

  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken || !rawToken.includes(".")) return null;

  const [encoded, signature] = rawToken.split(".");
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  if (!safeEqual(signature, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Builds the Set-Cookie header value with HttpOnly, SameSite=Lax, and Secure in prod.
 */
function buildSessionCookie(token, clear = false) {
  const isProd = process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
  const parts = [
    `${SESSION_COOKIE_NAME}=${clear ? "" : encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${clear ? 0 : SESSION_MAX_AGE_SECONDS}`
  ];
  if (isProd) parts.push("Secure");
  return parts.join("; ");
}

/**
 * Middleware-style guard for protected admin endpoints.
 * Checks valid session cookie, and for write methods verifies X-CSRF-Token.
 */
function requireAdmin(req, res) {
  const session = verifySession(req);
  if (!session) {
    sendJson(res, 401, { error: "Authentication required." });
    return null;
  }

  const isWriteMethod = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  if (isWriteMethod) {
    const csrfHeader = req.headers["x-csrf-token"] || "";
    if (!csrfHeader || !safeEqual(csrfHeader, session.csrf)) {
      sendJson(res, 403, { error: "Invalid or missing CSRF token." });
      return null;
    }
  }

  return session;
}

module.exports = {
  getAdminPassword,
  getSecret,
  safeEqual,
  checkRateLimit,
  recordFailedAttempt,
  clearAttempts,
  createSessionToken,
  verifySession,
  buildSessionCookie,
  requireAdmin
};
