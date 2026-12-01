/* ==========================================================================
   GET /api/auth/session
   Checks if the user has a valid session cookie and returns the CSRF token.
   ========================================================================== */

const { sendJson } = require("../_lib/http");
const { verifySession } = require("../_lib/auth");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const session = verifySession(req);
  if (!session) {
    return sendJson(res, 200, { authenticated: false });
  }

  return sendJson(res, 200, {
    authenticated: true,
    csrfToken: session.csrf
  });
};
