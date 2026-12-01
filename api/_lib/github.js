/* ==========================================================================
   GitHub Content Storage Helper
   Reads and writes JSON files & media in GitHub via the Contents API.
   Falls back to local content/ files during local development when GitHub
   environment variables are not set.
   ========================================================================== */

const fs = require("fs");
const path = require("path");

function getGitHubConfig() {
  return {
    token: process.env.GITHUB_TOKEN || "",
    owner: process.env.GITHUB_OWNER || "",
    repo: process.env.GITHUB_REPO || "",
    branch: process.env.GITHUB_BRANCH || "main"
  };
}

function isGitHubConfigured() {
  const cfg = getGitHubConfig();
  return Boolean(cfg.token && cfg.owner && cfg.repo);
}

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "PortfolioChannel-Admin",
    "X-GitHub-Api-Version": "2022-11-28"
  };
}

/**
 * Reads a JSON file from content/<filename>.
 * Uses GitHub API if configured, otherwise reads from local content/ directory.
 */
async function readContentFile(filename) {
  if (!isGitHubConfigured()) {
    const localPath = path.join(process.cwd(), "content", filename);
    const raw = fs.readFileSync(localPath, "utf8");
    return { data: JSON.parse(raw), sha: null };
  }

  const { token, owner, repo, branch } = getGitHubConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/content/${filename}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: githubHeaders(token) });

  if (!res.ok) {
    throw new Error(`GitHub read failed for ${filename} (${res.status}).`);
  }

  const fileObj = await res.json();
  const decoded = Buffer.from(fileObj.content, "base64").toString("utf8");
  return { data: JSON.parse(decoded), sha: fileObj.sha };
}

/**
 * Writes a JSON file to content/<filename> via GitHub commit (or local disk in dev).
 */
async function writeContentFile(filename, jsonData, commitMessage) {
  const formatted = JSON.stringify(jsonData, null, 2) + "\n";

  if (!isGitHubConfigured()) {
    if (process.env.VERCEL === "1") {
      throw new Error("GitHub storage environment variables are not configured.");
    }
    const localPath = path.join(process.cwd(), "content", filename);
    fs.writeFileSync(localPath, formatted, "utf8");
    return { committed: false, local: true };
  }

  const { token, owner, repo, branch } = getGitHubConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/content/${filename}`;

  // Fetch current SHA so GitHub knows which file version we are updating.
  let sha = undefined;
  const checkRes = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
    headers: githubHeaders(token)
  });
  if (checkRes.ok) {
    const existing = await checkRes.json();
    sha = existing.sha;
  }

  const putRes = await fetch(url, {
    method: "PUT",
    headers: {
      ...githubHeaders(token),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: commitMessage,
      content: Buffer.from(formatted, "utf8").toString("base64"),
      branch,
      ...(sha ? { sha } : {})
    })
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`GitHub write failed (${putRes.status}): ${errText}`);
  }

  return { committed: true };
}

/**
 * Reads a binary media file from content/media/<filename>.
 */
async function readMediaFile(filename) {
  const localPath = path.join(process.cwd(), "content", "media", filename);
  if (fs.existsSync(localPath)) {
    return fs.readFileSync(localPath);
  }

  if (!isGitHubConfigured()) {
    return null;
  }

  const { token, owner, repo, branch } = getGitHubConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/content/media/${filename}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: githubHeaders(token) });
  if (!res.ok) return null;

  const fileObj = await res.json();
  return Buffer.from(fileObj.content, "base64");
}

/**
 * Uploads a base64-encoded image to content/media/<filename>.
 */
async function writeMediaFile(filename, base64Content, commitMessage) {
  if (!isGitHubConfigured()) {
    if (process.env.VERCEL === "1") {
      throw new Error("GitHub storage environment variables are not configured.");
    }
    const dir = path.join(process.cwd(), "content", "media");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, filename), Buffer.from(base64Content, "base64"));
    return { committed: false, local: true };
  }

  const { token, owner, repo, branch } = getGitHubConfig();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/content/media/${filename}`;

  const putRes = await fetch(url, {
    method: "PUT",
    headers: {
      ...githubHeaders(token),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: commitMessage,
      content: base64Content,
      branch
    })
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`GitHub media upload failed (${putRes.status}): ${errText}`);
  }

  return { committed: true };
}

module.exports = {
  isGitHubConfigured,
  readContentFile,
  writeContentFile,
  readMediaFile,
  writeMediaFile
};
