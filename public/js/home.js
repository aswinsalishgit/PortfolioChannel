/* ==========================================================================
   PortfolioChannel — Homepage Live Hydrator
   Purpose: Updates homepage sections from /api/public so changes published
   in the Admin interface appear on the homepage automatically.
   ========================================================================== */

async function hydrateHome() {
  try {
    const [siteRes, projectsRes, writingRes, notesRes] = await Promise.all([
      fetch("/api/public?type=site"),
      fetch("/api/public?type=projects"),
      fetch("/api/public?type=writing"),
      fetch("/api/public?type=notes")
    ]);

    if (siteRes.ok) {
      const site = await siteRes.json();
      const nameEl = document.getElementById("intro-heading");
      const taglineEl = document.getElementById("home-tagline");
      const introEl = document.getElementById("home-intro");
      const currentlyEl = document.getElementById("home-currently");

      if (nameEl && site.name) nameEl.textContent = site.name;
      if (taglineEl && site.tagline) taglineEl.textContent = site.tagline;
      if (introEl && site.intro) introEl.textContent = site.intro;

      if (currentlyEl && Array.isArray(site.currently)) {
        currentlyEl.textContent = "";
        for (const text of site.currently) {
          const li = document.createElement("li");
          li.className = "entry-item";
          const p = document.createElement("p");
          p.className = "entry-summary";
          p.textContent = text;
          li.appendChild(p);
          currentlyEl.appendChild(li);
        }
      }
    }

    if (projectsRes.ok) {
      const projects = await projectsRes.json();
      const featured = projects.filter((p) => p.featured);
      const list = (featured.length > 0 ? featured : projects).slice(0, 3);
      const container = document.getElementById("home-projects");
      if (container) {
        container.textContent = "";
        for (const project of list) {
          const li = document.createElement("li");
          li.className = "entry-item";
          const row = document.createElement("div");
          row.className = "entry-row";

          const a = document.createElement("a");
          a.className = "entry-title";
          a.href = `/project?slug=${encodeURIComponent(project.slug)}`;
          a.textContent = project.title;

          const meta = document.createElement("span");
          meta.className = "entry-meta";
          meta.textContent = `${project.year} · ${project.status}`;

          row.appendChild(a);
          row.appendChild(meta);
          li.appendChild(row);

          if (project.shortDescription) {
            const p = document.createElement("p");
            p.className = "entry-summary";
            p.textContent = project.shortDescription;
            li.appendChild(p);
          }
          container.appendChild(li);
        }
      }
    }

    if (writingRes.ok) {
      const articles = (await writingRes.json())
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 3);
      const container = document.getElementById("home-writing");
      if (container) {
        container.textContent = "";
        for (const article of articles) {
          const li = document.createElement("li");
          li.className = "entry-item";
          const row = document.createElement("div");
          row.className = "entry-row";

          const a = document.createElement("a");
          a.className = "entry-title";
          a.href = `/article?slug=${encodeURIComponent(article.slug)}`;
          a.textContent = article.title;

          const time = document.createElement("time");
          time.className = "entry-meta";
          time.dateTime = article.date;
          time.textContent = article.date;

          row.appendChild(a);
          row.appendChild(time);
          li.appendChild(row);
          container.appendChild(li);
        }
      }
    }

    if (notesRes.ok) {
      const notes = (await notesRes.json())
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 2);
      const container = document.getElementById("home-notes");
      if (container) {
        container.textContent = "";
        for (const note of notes) {
          const li = document.createElement("li");
          li.className = "entry-item";
          const row = document.createElement("div");
          row.className = "entry-row";

          const topic = document.createElement("span");
          topic.className = "entry-title";
          topic.textContent = note.topic;

          const time = document.createElement("time");
          time.className = "entry-meta";
          time.dateTime = note.date;
          time.textContent = note.date;

          row.appendChild(topic);
          row.appendChild(time);
          li.appendChild(row);

          const p = document.createElement("p");
          p.className = "entry-summary";
          p.textContent = note.text;
          li.appendChild(p);
          container.appendChild(li);
        }
      }
    }
  } catch {
    // Keep static HTML fallback if API is unavailable.
  }
}

document.addEventListener("DOMContentLoaded", () => {
  hydrateHome();
  initHomeCarousel();
});

/**
 * Sets up the two-page homepage carousel:
 * - Updates the pill indicator on scroll/swipe
 * - Allows clicking indicators to slide smoothly
 * - Maps desktop mouse wheel to smooth horizontal sliding between Page 1 and Page 2
 */
function initHomeCarousel() {
  const track = document.getElementById("home-carousel");
  const slides = Array.from(document.querySelectorAll(".home-slide"));
  const dots = Array.from(document.querySelectorAll(".carousel-dot"));
  if (!track || slides.length === 0 || dots.length === 0) return;

  let currentIndex = 0;
  let wheelLocked = false;
  let touchStartX = 0;

  function goToSlide(index) {
    const nextIndex = Math.max(0, Math.min(slides.length - 1, index));
    currentIndex = nextIndex;

    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === nextIndex);
    });

    dots.forEach((dot, i) => {
      const active = i === nextIndex;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-current", active ? "true" : "false");
    });
  }

  for (const dot of dots) {
    dot.addEventListener("click", () => {
      goToSlide(Number(dot.dataset.slide));
    });
  }

  // Desktop mouse-wheel / trackpad support
  window.addEventListener("wheel", (event) => {
    if (wheelLocked) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (Math.abs(delta) < 12) return;

    if (delta > 0 && currentIndex === 0) {
      wheelLocked = true;
      goToSlide(1);
      setTimeout(() => { wheelLocked = false; }, 450);
    } else if (delta < 0 && currentIndex === 1) {
      wheelLocked = true;
      goToSlide(0);
      setTimeout(() => { wheelLocked = false; }, 450);
    }
  }, { passive: true });

  // Mobile touch-swipe support
  track.addEventListener("touchstart", (event) => {
    touchStartX = event.touches[0].clientX;
  }, { passive: true });

  track.addEventListener("touchend", (event) => {
    const diff = touchStartX - event.changedTouches[0].clientX;
    if (diff > 40 && currentIndex === 0) goToSlide(1);
    else if (diff < -40 && currentIndex === 1) goToSlide(0);
  }, { passive: true });
}
