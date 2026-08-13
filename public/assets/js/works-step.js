/***************************************************
 * Selected work — staircase offset
 *
 * The diagonal only reads as a staircase if each card's top edge starts
 * exactly where the previous card's bottom edge ends. That offset is the
 * first card's rendered height, which depends on its copy, the viewport and
 * the loaded font — so it cannot be a constant in the stylesheet.
 *
 * Writes --step-2 on the grid; CSS carries a sane fallback for the moment
 * before this runs and for no-JS.
 ***************************************************/
(function () {
  "use strict";

  function init() {
    var grid = document.querySelector(".bento");
    if (!grid) return;
    var cards = grid.querySelectorAll(".wcard");
    if (cards.length < 2) return;

    var GAP = 18; // matches the visual gap between columns

    function measure() {
      // Only step while the cards are actually side by side.
      if (!window.matchMedia("(min-width: 1200px)").matches) {
        grid.style.removeProperty("--step-2");
        grid.style.removeProperty("--step-4");
        grid.style.removeProperty("--step-6");
        grid.style.removeProperty("--step-4");
        grid.style.removeProperty("--step-6");
        return;
      }
      grid.style.setProperty("--step-2", cards[0].offsetHeight + GAP + "px");
      if (cards.length > 3) {
        grid.style.setProperty("--step-4", cards[2].offsetHeight + GAP + "px");
      }
      if (cards.length > 5) {
        grid.style.setProperty("--step-6", cards[4].offsetHeight + GAP + "px");
      }
    }

    measure();
    window.addEventListener("resize", measure);
    if (window.ResizeObserver) {
      // Card height changes with font load and any content change.
      var ro = new ResizeObserver(measure);
      ro.observe(cards[0]);
      if (cards[2]) ro.observe(cards[2]);
      if (cards[4]) ro.observe(cards[4]);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
