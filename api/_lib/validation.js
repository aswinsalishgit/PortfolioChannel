/* ==========================================================================
   Server-Side Input & Upload Validation
   Ensures only valid schemas, safe slugs, and allowed image files are saved.
   ========================================================================== */

const ALLOWED_TYPES = new Set(["projects", "writing", "notes", "site", "changelog"]);

const ALLOWED_IMAGE_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif"
};

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

function sanitizeSlug(slug) {
  return String(slug || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function validateContentType(type) {
  return ALLOWED_TYPES.has(type);
}

function isSafeUrl(url) {
  if (!url) return true;
  const trimmed = String(url).trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/api/media?file=")
  );
}

/**
 * Checks actual binary magic bytes so disguised HTML/script files are rejected.
 */
function matchesImageMagicBytes(buffer, contentType) {
  if (buffer.length < 12) return false;
  if (contentType === "image/png") {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (contentType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (contentType === "image/gif") {
    const header = buffer.subarray(0, 4).toString("ascii");
    return header === "GIF8";
  }
  if (contentType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

/**
 * Validates the structure of a content payload before writing to storage.
 */
function validateContentPayload(type, data) {
  if (type === "site") {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return "Site settings must be a JSON object.";
    }
    const links = data.about?.links || [];
    for (const link of links) {
      if (!isSafeUrl(link.url)) {
        return "Links must use http:// or https:// URLs.";
      }
    }
    return null;
  }

  if (!Array.isArray(data)) {
    return `${type} content must be a JSON array.`;
  }

  if (type === "projects") {
    for (const item of data) {
      if (!item.title || !sanitizeSlug(item.slug)) {
        return "Every project must have a title and valid slug.";
      }
      if (!isSafeUrl(item.githubUrl) || !isSafeUrl(item.liveUrl)) {
        return "Project URLs must use http:// or https://.";
      }
      for (const img of item.images || []) {
        if (!isSafeUrl(img.src)) {
          return "Project image URLs must be safe.";
        }
      }
    }
  }

  if (type === "writing") {
    for (const item of data) {
      if (!item.title || !sanitizeSlug(item.slug)) {
        return "Every article must have a title and valid slug.";
      }
    }
  }

  if (type === "notes") {
    for (const item of data) {
      if (!item.topic || !item.text) {
        return "Every note must have a topic and text.";
      }
    }
  }

  return null;
}

/**
 * Validates an image upload request and returns a safe filename or an error.
 */
function validateImageUpload(body) {
  const { filename, contentType, dataBase64 } = body || {};
  const ext = ALLOWED_IMAGE_TYPES[contentType];
  if (!ext) {
    return { error: "Only PNG, JPEG, WebP, and GIF images are allowed." };
  }

  if (!dataBase64 || typeof dataBase64 !== "string") {
    return { error: "Missing image data." };
  }

  const buffer = Buffer.from(dataBase64, "base64");
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    return { error: "Image must be between 1 byte and 2 MB." };
  }

  if (!matchesImageMagicBytes(buffer, contentType)) {
    return { error: "File contents do not match the declared image format." };
  }

  const baseName = String(filename || "image")
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "image";

  const safeFilename = `${Date.now()}-${baseName}.${ext}`;
  return { safeFilename, buffer };
}

module.exports = {
  validateContentType,
  validateContentPayload,
  validateImageUpload,
  sanitizeSlug
};
