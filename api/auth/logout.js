/* ==========================================================================
   POST /api/auth/logout
   Clears the HttpOnly session cookie.
   ========================================================================== */

const { sendJson } = require("../_lib/http");
const { buildSessionCookie } = require("../_lib/auth");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  return sendJson(
    res,
    200,
    { authenticated: false },
    { "Set-Cookie": buildSessionCookie("", true) }
  );
};
