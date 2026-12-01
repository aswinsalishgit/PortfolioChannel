/* ==========================================================================
   PortfolioChannel — Homepage Navigation Carousel
   Purpose: Smoothly scrolls between groups of 3 navigation titles and keeps
   the sidewise dot indicator in sync.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const viewport = document.getElementById("home-nav-viewport");
  const dots = Array.from(document.querySelectorAll(".nav-dot"));
  if (!viewport || dots.length === 0) return;

  function setActiveDot(activeIndex) {
    dots.forEach((dot, index) => {
      dot.setAttribute("aria-pressed", String(index === activeIndex));
    });
  }

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const page = Number(dot.dataset.page) || 0;
      viewport.scrollTo({
        left: page * viewport.clientWidth,
        behavior: "smooth"
      });
      setActiveDot(page);
    });
  });

  viewport.addEventListener("scroll", () => {
    const width = viewport.clientWidth || 1;
    const page = Math.round(viewport.scrollLeft / width);
    setActiveDot(Math.min(Math.max(page, 0), dots.length - 1));
  }, { passive: true });
});
