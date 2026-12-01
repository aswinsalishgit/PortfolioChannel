/* ==========================================================================
   PortfolioChannel — Homepage Navigation Carousel
   Shows one navigation title at a time with smooth scrolling and dot
   indicators. Supports touch swipe, mouse wheel, and dot clicks.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const carousel = document.getElementById("nav-carousel");
  const dotsContainer = document.getElementById("nav-dots");
  if (!carousel || !dotsContainer) return;

  const items = Array.from(carousel.querySelectorAll(".nav-carousel-item"));
  if (items.length === 0) return;

  let activeIndex = 0;
  let wheelLock = false;

  // Build dot indicator buttons
  const dots = items.map((item, index) => {
    const label = item.textContent.trim();
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "nav-dot";
    dot.setAttribute("aria-label", `Show ${label}`);
    dot.setAttribute("aria-current", index === 0 ? "true" : "false");
    dot.addEventListener("click", () => goToSlide(index));
    dotsContainer.appendChild(dot);
    return dot;
  });

  function updateDots(index) {
    activeIndex = index;
    dots.forEach((dot, i) => {
      dot.setAttribute("aria-current", i === index ? "true" : "false");
    });
  }

  function goToSlide(index) {
    const clamped = Math.max(0, Math.min(index, items.length - 1));
    carousel.scrollTo({
      left: clamped * carousel.clientWidth,
      behavior: "smooth"
    });
    updateDots(clamped);
  }

  // Sync active dot when user swipes or scrolls
  carousel.addEventListener("scroll", () => {
    if (carousel.clientWidth === 0) return;
    const index = Math.round(carousel.scrollLeft / carousel.clientWidth);
    if (index !== activeIndex && index >= 0 && index < items.length) {
      updateDots(index);
    }
  });

  // Allow mouse wheel to scroll smoothly between titles on desktop
  carousel.addEventListener(
    "wheel",
    (event) => {
      const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX)
        ? event.deltaY
        : event.deltaX;
      if (delta === 0) return;

      event.preventDefault();
      if (wheelLock) return;
      wheelLock = true;
      setTimeout(() => { wheelLock = false; }, 260);

      goToSlide(delta > 0 ? activeIndex + 1 : activeIndex - 1);
    },
    { passive: false }
  );
});
