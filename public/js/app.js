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
 * Navigates between separate pages smoothly without a full browser reload
 * by fetching the target HTML, swapping <main> and metadata, and updating history.
 */
async function navigateSmoothly(href, direction = 1) {
  const outClass = direction >= 0 ? "is-transitioning-next" : "is-transitioning-prev";
  const inClass = direction >= 0 ? "is-entering-next" : "is-entering-prev";
  document.body.classList.add(outClass);
  try {
    const [res] = await Promise.all([
      fetch(href),
      new Promise((r) => setTimeout(r, 220))
    ]);
    if (!res.ok) throw new Error("Page load failed");

    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    const nextMain = doc.querySelector("main");
    const currentMain = document.querySelector("main");
    const nextContainer = doc.querySelector(".page-container");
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

    // Re-run header active state, page indicator, and any page-specific scripts
    const header = document.getElementById("site-header");
    if (header) {
      header.textContent = "";
      renderHeader();
    }
    const oldDots = document.querySelector(".carousel-dots");
    if (oldDots) oldDots.remove();
    initPageIndicatorAndScrollNav();

    // Load dynamic content if target page uses a data script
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
  }
}

/**
 * Renders a minimal pill indicator at the bottom of separate pages
 * showing the current page among About, Projects, Stories, Resume, Contact,
 * and enables smooth scroll/swipe navigation between them.
 */
function initPageIndicatorAndScrollNav() {
  if (document.body.classList.contains("home-body")) return;

  const currentIndex = NAV_ITEMS.findIndex((item) => isCurrentPage(item.href));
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
      if (index !== currentIndex) {
        navigateSmoothly(item.href, index > currentIndex ? 1 : -1);
      }
    });
    nav.appendChild(btn);
  });

  document.body.appendChild(nav);

  let navLocked = false;
  window.addEventListener("wheel", (event) => {
    if (navLocked || Math.abs(event.deltaY) < 25) return;
    const atTop = window.scrollY <= 2;
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

    if (event.deltaY > 0 && atBottom && currentIndex < NAV_ITEMS.length - 1) {
      navLocked = true;
      navigateSmoothly(NAV_ITEMS[currentIndex + 1].href, 1);
    } else if (event.deltaY < 0 && atTop && currentIndex > 0) {
      navLocked = true;
      navigateSmoothly(NAV_ITEMS[currentIndex - 1].href, -1);
    }
  }, { passive: true });

  // Mobile horizontal touch swipe between pages
  let touchStartX = 0;
  let touchStartY = 0;
  window.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }, { passive: true });

  window.addEventListener("touchend", (event) => {
    if (navLocked || event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.2) return;

    if (dx < 0 && currentIndex < NAV_ITEMS.length - 1) {
      navLocked = true;
      navigateSmoothly(NAV_ITEMS[currentIndex + 1].href, 1);
    } else if (dx > 0 && currentIndex > 0) {
      navLocked = true;
      navigateSmoothly(NAV_ITEMS[currentIndex - 1].href, -1);
    }
  }, { passive: true });
}

// Run layout setup once the HTML document has finished parsing.
document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  initPageIndicatorAndScrollNav();
});
