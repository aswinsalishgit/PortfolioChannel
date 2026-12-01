/* ==========================================================================
   PortfolioChannel — Shared Layout & Navigation Script
   Purpose: Renders the shared header and footer on every public page
   so we don't duplicate navigation HTML across multiple files.
   ========================================================================== */

/**
 * Navigation links for the public website.
 * Keeping them in one array makes it easy to add or rename pages later.
 */
const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Writing", href: "/writing" },
  { label: "Notes", href: "/notes" },
  { label: "About", href: "/about" },
  { label: "Archive", href: "/archive" }
];

/**
 * Checks whether a navigation link matches the current browser URL.
 * What it does: Compares the current path to the link's href.
 * Why it exists: Highlights the active page in the text-based navigation.
 * How it works: Normalizes trailing ".html" or "/" so both local and Vercel URLs match.
 */
function isCurrentPage(href) {
  const currentPath = window.location.pathname.replace(/\.html$/, "") || "/";
  const normalizedCurrent = currentPath === "/index" ? "/" : currentPath;
  return normalizedCurrent === href;
}

/**
 * Builds and inserts the shared site header into #site-header.
 * What it does: Creates the site title link and navigation list using safe DOM methods.
 * Why it exists: Keeps header markup in one place instead of repeating it in every HTML file.
 * How it works: Creates elements with document.createElement and appends them to the placeholder.
 */
function renderHeader() {
  const headerElement = document.getElementById("site-header");
  if (!headerElement) return;

  const titleLink = document.createElement("a");
  titleLink.href = "/";
  titleLink.className = "site-title";
  titleLink.textContent = "PortfolioChannel";

  const nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Primary navigation");

  const navList = document.createElement("ul");
  navList.className = "site-nav";

  for (const item of NAV_ITEMS) {
    const listItem = document.createElement("li");
    const link = document.createElement("a");
    link.href = item.href;
    link.textContent = item.label;

    if (isCurrentPage(item.href)) {
      link.setAttribute("aria-current", "page");
    }

    listItem.appendChild(link);
    navList.appendChild(listItem);
  }

  nav.appendChild(navList);
  headerElement.appendChild(titleLink);
  headerElement.appendChild(nav);
}

/**
 * Builds and inserts the shared site footer into #site-footer.
 * What it does: Renders a minimal footer with a short note and archive/source links.
 * Why it exists: Ensures every page shares the same quiet ending.
 * How it works: Populates the #site-footer element once the DOM is ready.
 */
function renderFooter() {
  const footerElement = document.getElementById("site-footer");
  if (!footerElement) return;

  const statement = document.createElement("p");
  statement.textContent = "PortfolioChannel — A quiet, personal archive.";

  const links = document.createElement("div");
  links.className = "footer-links";

  const footerItems = [
    { label: "Archive", href: "/archive" },
    { label: "GitHub", href: "https://github.com/aswinsalishgit/PortfolioChannel" }
  ];

  for (const item of footerItems) {
    const link = document.createElement("a");
    link.href = item.href;
    link.textContent = item.label;
    if (item.href.startsWith("http")) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    links.appendChild(link);
  }

  footerElement.appendChild(statement);
  footerElement.appendChild(links);
}

// Run layout setup once the HTML document has finished parsing.
document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
});
