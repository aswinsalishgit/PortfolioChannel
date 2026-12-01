/* ==========================================================================
   GET /api/public?type=projects|writing|notes|site|changelog
   Serves published public content only. Drafts and private notes are stripped
   on the server before sending the response.
   ========================================================================== */

const { sendJson } = require("./_lib/http");
const { readContentFile } = require("./_lib/github");
const { validateContentType } = require("./_lib/validation");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const url = new URL(req.url, "http://localhost");
  const type = url.searchParams.get("type") || "";
  if (!validateContentType(type)) {
    return sendJson(res, 400, { error: "Invalid content type." });
  }

  try {
    const { data } = await readContentFile(`${type}.json`);
    let publicData = data;

    if (type === "projects" || type === "writing") {
      publicData = data.filter((item) => item.publicationStatus === "published");
    } else if (type === "notes") {
      publicData = data.filter((item) => item.visibility === "public");
    }

    return sendJson(res, 200, publicData, {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60"
    });
  } catch (error) {
    return sendJson(res, 500, { error: "Failed to load content." });
  }
};
