/* ==========================================================================
   PortfolioChannel — Homepage Navigation Carousel
   Shows one navigation title at a time, supports swipe/scroll/wheel/buttons,
   and updates the "1 / 6" indicator.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const track = document.getElementById("nav-carousel-track");
  const indicator = document.getElementById("carousel-indicator");
  const prevBtn = document.getElementById("carousel-prev");
  const nextBtn = document.getElementById("carousel-next");
  if (!track || !indicator) return;

  const slides = track.querySelectorAll(".nav-carousel-slide");
  const total = slides.length;

  function getCurrentIndex() {
    const width = track.clientWidth || 1;
    return Math.min(total - 1, Math.max(0, Math.round(track.scrollLeft / width)));
  }

  function updateIndicator() {
    indicator.textContent = `${getCurrentIndex() + 1} / ${total}`;
  }

  function scrollToIndex(index) {
    const clamped = Math.min(total - 1, Math.max(0, index));
    track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
  }

  track.addEventListener("scroll", updateIndicator, { passive: true });

  // Convert vertical mouse-wheel scrolling over the title into horizontal steps.
  track.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.preventDefault();
      const direction = event.deltaY > 0 ? 1 : -1;
      scrollToIndex(getCurrentIndex() + direction);
    }
  }, { passive: false });

  if (prevBtn) {
    prevBtn.addEventListener("click", () => scrollToIndex(getCurrentIndex() - 1));
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => scrollToIndex(getCurrentIndex() + 1));
  }

  updateIndicator();
});
