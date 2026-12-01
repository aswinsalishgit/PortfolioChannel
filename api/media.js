/* ==========================================================================
   GET /api/media?file=<filename>
   Serves uploaded images from content/media/ safely.
   ========================================================================== */

const path = require("path");
const { readMediaFile } = require("./_lib/github");

const MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif"
};

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.writeHead(405);
    return res.end("Method not allowed");
  }

  const url = new URL(req.url, "http://localhost");
  const file = url.searchParams.get("file") || "";

  // Allow only simple alphanumeric filenames with safe extensions.
  if (!/^[a-zA-Z0-9._-]+$/.test(file) || file.includes("..")) {
    res.writeHead(400);
    return res.end("Invalid filename");
  }

  const ext = path.extname(file).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (!mime) {
    res.writeHead(400);
    return res.end("Unsupported file type");
  }

  try {
    const buffer = await readMediaFile(file);
    if (!buffer) {
      res.writeHead(404);
      return res.end("Not found");
    }

    res.writeHead(200, {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable"
    });
    return res.end(buffer);
  } catch {
    res.writeHead(500);
    return res.end("Error reading media");
  }
};
