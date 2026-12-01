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
window.__pcDataCache = window.__pcDataCache || new Map();
let navLocked = false;

window.fetchPublicData = async function fetchPublicData(type) {
  if (window.__pcDataCache.has(type)) {
    return window.__pcDataCache.get(type);
  }
  const res = await fetch(`/api/public?type=${encodeURIComponent(type)}`);
  if (!res.ok) throw new Error(`Could not load ${type}`);
  const data = await res.json();
  window.__pcDataCache.set(type, data);
  return data;
};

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
    { label: "GitHub", href: "https://github.com/aswinsalishgit" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/aswinsalish/" },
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
  for (const el of document.querySelectorAll(".carousel-dots, .page-nav-btn")) {
    el.remove();
  }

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

  if (currentIndex > 0) {
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "page-nav-btn page-nav-prev";
    prevBtn.textContent = "Prev";
    prevBtn.addEventListener("click", () => {
      if (!navLocked) navigateSmoothly(NAV_ITEMS[currentIndex - 1].href, -1);
    });
    document.body.appendChild(prevBtn);
  }

  if (currentIndex < NAV_ITEMS.length - 1) {
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "page-nav-btn page-nav-next";
    nextBtn.textContent = "Next";
    nextBtn.addEventListener("click", () => {
      if (!navLocked) navigateSmoothly(NAV_ITEMS[currentIndex + 1].href, 1);
    });
    document.body.appendChild(nextBtn);
  }
}

function initPageIndicatorAndScrollNav() {
  if (document.body.classList.contains("home-body")) return;
  if (getCurrentNavIndex() === -1) return;

  renderPageIndicator();

  for (const item of NAV_ITEMS) {
    fetchPageHtml(item.href).catch(() => {});
  }
  for (const type of ["site", "projects", "writing"]) {
    window.fetchPublicData(type).catch(() => {});
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  initPageIndicatorAndScrollNav();
});
