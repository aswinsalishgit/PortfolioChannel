/* ==========================================================================
   GET / PUT /api/admin/content?type=projects|writing|notes|site|changelog
   Protected admin endpoint for reading all content (including drafts) and
   saving updates to GitHub (or local content/ in dev).
   ========================================================================== */

const { sendJson, readJsonBody } = require("../_lib/http");
const { requireAdmin } = require("../_lib/auth");
const { readContentFile, writeContentFile } = require("../_lib/github");
const { validateContentType, validateContentPayload } = require("../_lib/validation");

module.exports = async function handler(req, res) {
  const session = requireAdmin(req, res);
  if (!session) return;

  const url = new URL(req.url, "http://localhost");
  const type = url.searchParams.get("type") || "";
  if (!validateContentType(type)) {
    return sendJson(res, 400, { error: "Invalid content type." });
  }

  if (req.method === "GET") {
    try {
      const { data } = await readContentFile(`${type}.json`);
      return sendJson(res, 200, data);
    } catch (error) {
      return sendJson(res, 500, { error: error.message || "Failed to read content." });
    }
  }

  if (req.method === "PUT") {
    try {
      const body = await readJsonBody(req, 2 * 1024 * 1024);
      const data = body.data;
      const validationError = validateContentPayload(type, data);
      if (validationError) {
        return sendJson(res, 400, { error: validationError });
      }

      const commitMessage =
        typeof body.message === "string" && body.message.trim()
          ? body.message.trim().slice(0, 120)
          : `Update ${type} via PortfolioChannel Admin`;

      const result = await writeContentFile(`${type}.json`, data, commitMessage);
      return sendJson(res, 200, { ok: true, ...result });
    } catch (error) {
      return sendJson(res, 500, { error: error.message || "Failed to save content." });
    }
  }

  return sendJson(res, 405, { error: "Method not allowed." });
};
