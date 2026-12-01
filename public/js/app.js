/* ==========================================================================
   PortfolioChannel — Shared Layout & Navigation Script
   Purpose: Renders the shared header and footer on every public page,
   and handles smooth horizontal page transitions & progress indicator.
   ========================================================================== */

const NAV_ITEMS = [
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Stories", href: "/stories" },
  { label: "Resume", href: "/resume" },
  { label: "Contact", href: "/contact" }
];

const pageCache = new Map();
let navLocked = false;

function isCurrentPage(href) {
  const currentPath = window.location.pathname.replace(/\.html$/, "") || "/";
  const normalizedCurrent = currentPath === "/index" ? "/" : currentPath;
  return normalizedCurrent === href;
}

function getCurrentNavIndex() {
  return NAV_ITEMS.findIndex((item) => isCurrentPage(item.href));
}

function renderHeader() {
  const headerElement = document.getElementById("site-header");
  if (!headerElement) return;

  const nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Primary navigation");

  const navList = document.createElement("ul");
  navList.className = "site-nav";

  const headerItems = [{ label: "Home", href: "/" }, ...NAV_ITEMS];

  for (const item of headerItems) {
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

function renderFooter() {
  const footerElement = document.getElementById("site-footer");
  if (!footerElement) return;

  const links = document.createElement("div");
  links.className = "footer-links";

  const footerItems = [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/aswinsalish/" },
    { label: "GitHub", href: "https://github.com/aswinsalishgit" },
    { label: "Email", href: "mailto:aswinpulikottil@gmail.com" }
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

const apiCache = new Map();

/**
 * Fetches and caches /api/public?type=... so page switches are instant.
 */
window.fetchPublicContent = async function fetchPublicContent(type) {
  if (apiCache.has(type)) return apiCache.get(type);
  const promise = fetch(`/api/public?type=${encodeURIComponent(type)}`).then((res) => {
    if (!res.ok) throw new Error(`Could not load ${type}.`);
    return res.json();
  });
  apiCache.set(type, promise);
  return promise;
};

async function fetchPageHtml(href) {
  if (pageCache.has(href)) return pageCache.get(href);
  const res = await fetch(href);
  if (!res.ok) throw new Error("Page load failed");
  const html = await res.text();
  pageCache.set(href, html);
  return html;
}

async function navigateSmoothly(href, direction = 1) {
  navLocked = true;
  const outClass = direction >= 0 ? "is-transitioning-next" : "is-transitioning-prev";
  const inClass = direction >= 0 ? "is-entering-next" : "is-entering-prev";
  document.body.classList.add(outClass);

  try {
    const [html] = await Promise.all([
      fetchPageHtml(href),
      new Promise((r) => setTimeout(r, 260))
    ]);

    const doc = new DOMParser().parseFromString(html, "text/html");
    const nextMain = doc.querySelector("main");
    const currentMain = document.querySelector("main");
    const nextContainer = document.querySelector(".page-container");
    const currentContainer = document.querySelector(".page-container");

    if (!nextMain || !currentMain) throw new Error("Missing main");

    document.title = doc.title;
    document.body.className = `${doc.body.className} ${inClass}`.trim();
    if (nextContainer && currentContainer) {
      currentContainer.className = nextContainer.className;
    }
    currentMain.replaceWith(nextMain);
    window.history.pushState({}, "", href);
    window.scrollTo(0, 0);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.remove(inClass);
      });
    });

    const header = document.getElementById("site-header");
    if (header) {
      header.textContent = "";
      renderHeader();
    }
    renderPageIndicator();

    for (const s of doc.querySelectorAll("script[src]")) {
      const src = s.getAttribute("src");
      if (src && src !== "/js/app.js") {
        const script = document.createElement("script");
        script.src = src;
        document.body.appendChild(script);
      }
    }
  } catch {
    document.body.classList.remove(outClass, inClass);
    window.location.href = href;
  } finally {
    setTimeout(() => {
      navLocked = false;
    }, 320);
  }
}

function renderPageIndicator() {
  const existing = document.querySelector(".carousel-dots");
  if (existing) existing.remove();

  if (document.body.classList.contains("home-body")) return;
  const currentIndex = getCurrentNavIndex();
  if (currentIndex === -1) return;

  const nav = document.createElement("nav");
  nav.className = "carousel-dots";
  nav.setAttribute("aria-label", "Page progress");

  NAV_ITEMS.forEach((item, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = index === currentIndex ? "carousel-dot is-active" : "carousel-dot";
    btn.setAttribute("aria-label", item.label);
    if (index === currentIndex) btn.setAttribute("aria-current", "true");
    btn.addEventListener("click", () => {
      if (!navLocked && index !== currentIndex) {
        navigateSmoothly(item.href, index > currentIndex ? 1 : -1);
      }
    });
    nav.appendChild(btn);
  });

  document.body.appendChild(nav);
}

function initPageIndicatorAndScrollNav() {
  if (document.body.classList.contains("home-body")) return;
  if (getCurrentNavIndex() === -1) return;

  renderPageIndicator();

  for (const item of NAV_ITEMS) {
    fetchPageHtml(item.href).catch(() => {});
  }
  for (const type of ["site", "projects", "writing"]) {
    window.fetchPublicContent(type).catch(() => {});
  }

  window.addEventListener("wheel", (event) => {
    if (navLocked || Math.abs(event.deltaY) < 25) return;
    const main = document.querySelector("main");
    const mainIsScrollable = main && main.scrollHeight > main.clientHeight + 2;
    if (mainIsScrollable && event.target instanceof Element && event.target.closest("main")) {
      return;
    }

    const currentIndex = getCurrentNavIndex();
    if (currentIndex === -1) return;

    if (event.deltaY > 0 && currentIndex < NAV_ITEMS.length - 1) {
      navigateSmoothly(NAV_ITEMS[currentIndex + 1].href, 1);
    } else if (event.deltaY < 0 && currentIndex > 0) {
      navigateSmoothly(NAV_ITEMS[currentIndex - 1].href, -1);
    }
  }, { passive: true });

  let touchStartX = 0;
  let touchStartY = 0;
  window.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }, { passive: true });

  window.addEventListener("touchend", (event) => {
    if (navLocked || event.changedTouches.length !== 1) return;
    const currentIndex = getCurrentNavIndex();
    if (currentIndex === -1) return;

    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.2) return;

    if (dx < 0 && currentIndex < NAV_ITEMS.length - 1) {
      navigateSmoothly(NAV_ITEMS[currentIndex + 1].href, 1);
    } else if (dx > 0 && currentIndex > 0) {
      navigateSmoothly(NAV_ITEMS[currentIndex - 1].href, -1);
    }
  }, { passive: true });
}

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  initPageIndicatorAndScrollNav();
});
