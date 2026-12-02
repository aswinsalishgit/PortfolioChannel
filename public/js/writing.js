/* ==========================================================================
   PortfolioChannel — Writing Archive & Article Detail Renderer
   Purpose: Reads articles from JSON and renders /writing or /article?slug=...
   ========================================================================== */

/**
 * Fetches all articles and returns only published ones, sorted newest first.
 * What it does: Requests /data/writing.json, filters drafts, and sorts by date.
 * Why it exists: Keeps draft essays hidden and orders the archive chronologically.
 * How it works: Uses fetch() and String.prototype.localeCompare() on YYYY-MM-DD dates.
 */
async function fetchPublishedArticles() {
  const response = await fetch("/data/writing.json");
  if (!response.ok) throw new Error("Could not load writing data.");
  const articles = await response.json();
  return articles
    .filter((article) => article.publicationStatus === "published")
    .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Renders the list of published articles into #writing-list.
 */
async function renderWritingList() {
  const listElement = document.getElementById("writing-list");
  if (!listElement) return;

  try {
    const articles = await fetchPublishedArticles();
    listElement.textContent = "";

    if (articles.length === 0) {
      listElement.textContent = "No published articles yet.";
      return;
    }

    for (const article of articles) {
      const item = document.createElement("li");
      item.className = "entry-item";

      const row = document.createElement("div");
      row.className = "entry-row";

      const link = document.createElement("a");
      link.className = "entry-title";
      link.href = `/article?slug=${encodeURIComponent(article.slug)}`;
      link.textContent = article.title;

      const meta = document.createElement("span");
      meta.className = "entry-meta";
      meta.textContent = article.category
        ? `${article.date} · ${article.category}`
        : article.date;

      row.appendChild(link);
      row.appendChild(meta);
      item.appendChild(row);
      listElement.appendChild(item);
    }
  } catch (error) {
    listElement.textContent = "Unable to load writing right now.";
  }
}

/**
 * Converts plain text separated by blank lines into safe headings and paragraphs.
 * What it does: Splits text on double newlines; lines starting with "## " become <h2>.
 * Why it exists: Gives long-form articles structure without a markdown library or innerHTML.
 * How it works: Uses textContent so raw HTML inside text is never executed.
 */
function renderArticleBlocks(container, rawContent) {
  const blocks = String(rawContent || "").split(/\n\s*\n/);

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith("## ")) {
      const heading = document.createElement("h2");
      heading.textContent = trimmed.slice(3).trim();
      container.appendChild(heading);
    } else {
      const paragraph = document.createElement("p");
      paragraph.textContent = trimmed;
      container.appendChild(paragraph);
    }
  }
}

/**
 * Renders a single article on /article?slug=...
 */
async function renderArticleDetail() {
  const container = document.getElementById("article-detail");
  if (!container) return;

  const slug = new URLSearchParams(window.location.search).get("slug");
  if (!slug) {
    container.textContent = "No article specified.";
    return;
  }

  try {
    const articles = await fetchPublishedArticles();
    const article = articles.find((item) => item.slug === slug);

    if (!article) {
      document.title = "Article Not Found — Aswin Salish";
      container.textContent = "Article not found.";
      return;
    }

    document.title = `${article.title} — Aswin Salish`;
    container.textContent = "";

    const header = document.createElement("header");
    header.className = "detail-header";

    const title = document.createElement("h1");
    title.textContent = article.title;
    header.appendChild(title);

    const meta = document.createElement("p");
    meta.className = "detail-meta";
    meta.textContent = article.category
      ? `${article.date} · ${article.category}`
      : article.date;
    header.appendChild(meta);

    container.appendChild(header);

    const body = document.createElement("div");
    body.className = "article-body";
    renderArticleBlocks(body, article.content);
    container.appendChild(body);
  } catch (error) {
    container.textContent = "Unable to load this article right now.";
  }
}

function initWritingPage() {
  renderWritingList();
  renderArticleDetail();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initWritingPage);
} else {
  initWritingPage();
}
