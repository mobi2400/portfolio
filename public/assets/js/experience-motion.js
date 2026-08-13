/***************************************************
 * Experience rows — motion
 *
 * Two effects, both cheap and both meaning-carrying:
 *
 *   1. Reveal. Each pill rises 28px and fades as it enters, staggered 90ms
 *      apart, on the Standard tier (500ms, power2.out). AOS was doing this at
 *      2000ms with alternating directions, which read as three unrelated
 *      animations rather than one list arriving.
 *
 *   2. Sheen. A soft radial highlight tracks the pointer inside the row it is
 *      over. It is driven by two CSS custom properties (--mx / --my) written
 *      on pointermove and rAF-throttled, so the browser only ever repaints a
 *      gradient — no layout, no per-frame JS styling of children.
 *
 * Pointer effects are hover-only by nature, so nothing here carries meaning a
 * touch user loses: the row is fully readable and fully linked without them.
 ***************************************************/
(function () {
  "use strict";

  function init() {
    var rows = [].slice.call(document.querySelectorAll("[data-exp-row]"));
    if (!rows.length) return;

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---- 1. staggered reveal ------------------------------------------- */
    if (!reduceMotion && window.IntersectionObserver) {
      rows.forEach(function (r) {
        r.classList.add("is-pending");
      });
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            var idx = rows.indexOf(e.target);
            e.target.style.transitionDelay = idx * 90 + "ms";
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          });
        },
        { threshold: 0.2, rootMargin: "0px 0px -10% 0px" }
      );
      rows.forEach(function (r) {
        io.observe(r);
      });
    }

    /* ---- 2. pointer sheen ----------------------------------------------- */
    if (reduceMotion || !window.matchMedia("(hover: hover)").matches) return;

    var sheenTargets = [].slice.call(
      document.querySelectorAll("[data-exp-row], [data-sheen]")
    );
    sheenTargets.forEach(function (row) {
      var queued = false;
      var lastX = 0;
      var lastY = 0;

      function write() {
        queued = false;
        row.style.setProperty("--mx", lastX + "%");
        row.style.setProperty("--my", lastY + "%");
      }

      row.addEventListener(
        "pointermove",
        function (e) {
          var rect = row.getBoundingClientRect();
          lastX = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
          lastY = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
          if (queued) return;
          queued = true;
          window.requestAnimationFrame(write);
        },
        { passive: true }
      );
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
