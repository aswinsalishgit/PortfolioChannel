/* ==========================================================================
   POST /api/admin/upload
   Protected admin endpoint to upload validated images to content/media/.
   ========================================================================== */

const { sendJson, readJsonBody } = require("../_lib/http");
const { requireAdmin } = require("../_lib/auth");
const { writeMediaFile } = require("../_lib/github");
const { validateImageUpload } = require("../_lib/validation");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const session = requireAdmin(req, res);
  if (!session) return;

  try {
    // Allow slightly more than 2MB raw JSON due to base64 overhead (~2.8MB)
    const body = await readJsonBody(req, 3 * 1024 * 1024);
    const validation = validateImageUpload(body);

    if (validation.error) {
      return sendJson(res, 400, { error: validation.error });
    }

    const result = await writeMediaFile(
      validation.safeFilename,
      validation.buffer.toString("base64"),
      `Upload media ${validation.safeFilename}`
    );

    return sendJson(res, 200, {
      ok: true,
      filename: validation.safeFilename,
      url: `/api/media?file=${encodeURIComponent(validation.safeFilename)}`,
      ...result
    });
  } catch (error) {
    return sendJson(res, 500, { error: error.message || "Upload failed." });
  }
};
