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
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Stories", href: "/stories" },
  { label: "Resume", href: "/resume" },
  { label: "Contact", href: "/contact" }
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

  footerElement.appendChild(links);
}

/**
 * Renders the bottom pill indicator and enables scroll/swipe navigation
 * between pages when <body data-page-nav="true"> is present.
 */
function initPageNavigation() {
  if (document.body.dataset.pageNav !== "true") return;

  const currentIndex = NAV_ITEMS.findIndex((item) => isCurrentPage(item.href));
  if (currentIndex === -1) return;

  const nav = document.createElement("nav");
  nav.className = "carousel-dots";
  nav.setAttribute("aria-label", "Page navigation");

  function navigateTo(href) {
    document.body.classList.add("is-leaving");
    setTimeout(() => {
      window.location.href = href;
    }, 200);
  }

  NAV_ITEMS.forEach((item, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = index === currentIndex ? "carousel-dot is-active" : "carousel-dot";
    dot.setAttribute("aria-label", item.label);
    if (index === currentIndex) {
      dot.setAttribute("aria-current", "true");
    }
    dot.addEventListener("click", () => {
      if (index !== currentIndex) navigateTo(item.href);
    });
    nav.appendChild(dot);
  });

  document.body.appendChild(nav);

  let navLocked = false;
  window.addEventListener("wheel", (event) => {
    if (navLocked) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (Math.abs(delta) < 18) return;

    if (delta > 0 && currentIndex < NAV_ITEMS.length - 1) {
      navLocked = true;
      navigateTo(NAV_ITEMS[currentIndex + 1].href);
    } else if (delta < 0 && currentIndex > 0) {
      navLocked = true;
      navigateTo(NAV_ITEMS[currentIndex - 1].href);
    }
  }, { passive: true });
}

// Run layout setup once the HTML document has finished parsing.
document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  initPageNavigation();
});
