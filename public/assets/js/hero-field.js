/***************************************************
 * Hero background — byte field
 *
 * A slow drift of monospace glyphs (mostly 0 and 1) arranged in three depth
 * layers. The far layer is small, dim and nearly still; the near layer is
 * larger, darker and moves fastest. That parallax is what reads as depth —
 * the field feels like something you are looking *into*, not a pattern
 * printed on the page.
 *
 * Two events happen on top of the drift:
 *   - bit flip: a single glyph toggles 0 <-> 1 and flashes orange, then
 *     settles back. Constant, small, unpredictable.
 *   - byte forming: occasionally eight neighbouring glyphs on one row
 *     brighten together for a moment — a byte assembling out of noise.
 *
 * Deliberately NOT a neural-network / node-and-edge graphic: every AI site
 * ships that, and connected dots are a picture of a diagram rather than a
 * picture of anything real.
 *
 * Constraints:
 *   - prefers-reduced-motion: one static frame, no animation loop
 *   - pauses when the tab is hidden or the hero is scrolled out of view
 *   - pointer-events: none, aria-hidden, sits behind all hero content
 *   - DPR capped so a high-density phone doesn't render 4x the pixels
 ***************************************************/
(function () {
  "use strict";

  var GLYPHS = ["0", "1", "0", "1", "0", "1", "{", "}", "<", ">", "/", ";"];
  var DPR_CAP = 2;
  var FLIP_EVERY = 140; // ms between bit flips
  var BYTE_EVERY = 2600; // ms between byte formations
  var BYTE_LEN = 8;

  // Three depth layers: [size, alpha, speed, share of total glyphs]
  var LAYERS = [
    { size: 10, alpha: 0.18, speed: 0.05, share: 0.5 },
    { size: 13, alpha: 0.28, speed: 0.11, share: 0.32 },
    { size: 17, alpha: 0.5, speed: 0.2, share: 0.12 },
  ];

  function init() {
    var canvas = document.getElementById("hero-field");
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext("2d");
    var host = canvas.parentElement;
    var cells = [];
    var width = 0;
    var height = 0;
    var raf = null;
    var visible = true;
    var lastFlip = 0;
    var lastByte = 0;

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      var rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      cells = [];
      // Density scales with area so a phone doesn't get a wall of characters
      // and a wide desktop doesn't get a sparse dusting.
      var total = Math.round((width * height) / 5200);
      total = Math.max(60, Math.min(total, 260));

      for (var li = 0; li < LAYERS.length; li++) {
        var layer = LAYERS[li];
        var count = Math.round(total * layer.share);
        for (var i = 0; i < count; i++) {
          cells.push({
            x: Math.random() * width,
            y: Math.random() * height,
            // Mostly downward-and-sideways drift, slower the further away.
            vx: (Math.random() - 0.5) * layer.speed,
            vy: layer.speed * (0.4 + Math.random() * 0.6),
            size: layer.size,
            alpha: layer.alpha,
            g: GLYPHS[(Math.random() * GLYPHS.length) | 0],
            flash: 0, // orange flash after a bit flip
            glow: 0, // white-hot when part of a forming byte
            row: 0,
          });
        }
      }
      // Rows let "a byte" mean eight glyphs that actually sit near each other.
      cells.sort(function (a, b) {
        return a.y - b.y;
      });
      for (var c = 0; c < cells.length; c++) cells[c].row = (c / BYTE_LEN) | 0;
    }

    function flipBit() {
      var c = cells[(Math.random() * cells.length) | 0];
      if (!c) return;
      if (c.g === "0") c.g = "1";
      else if (c.g === "1") c.g = "0";
      else c.g = Math.random() > 0.5 ? "0" : "1";
      c.flash = 1;
    }

    function formByte() {
      var start = (Math.random() * Math.max(1, cells.length - BYTE_LEN)) | 0;
      for (var i = start; i < start + BYTE_LEN && i < cells.length; i++) {
        cells[i].glow = 1;
        cells[i].g = Math.random() > 0.5 ? "1" : "0";
      }
    }

    function draw(now) {
      ctx.clearRect(0, 0, width, height);

      if (!reduceMotion) {
        if (now - lastFlip > FLIP_EVERY) {
          lastFlip = now;
          flipBit();
        }
        if (now - lastByte > BYTE_EVERY) {
          lastByte = now;
          formByte();
        }
      }

      ctx.textBaseline = "middle";
      ctx.textAlign = "center";

      for (var i = 0; i < cells.length; i++) {
        var c = cells[i];

        if (!reduceMotion) {
          c.x += c.vx;
          c.y += c.vy;
          // Wrap rather than bounce: a drifting field has no walls.
          if (c.y > height + 10) {
            c.y = -10;
            c.x = Math.random() * width;
          }
          if (c.x < -10) c.x = width + 10;
          if (c.x > width + 10) c.x = -10;
          c.flash *= 0.9;
          c.glow *= 0.965;
        }

        ctx.font =
          c.size +
          "px ui-monospace, SFMono-Regular, Menlo, 'JetBrains Mono', monospace";

        if (c.flash > 0.05) {
          // A bit just flipped — the only moment anything is coloured.
          ctx.fillStyle = "rgba(48, 96, 207, " + (c.alpha + c.flash * 0.85) + ")";
        } else if (c.glow > 0.05) {
          // Part of a byte currently forming.
          ctx.fillStyle = "rgba(17, 17, 17, " + (c.alpha + c.glow * 0.5) + ")";
        } else {
          ctx.fillStyle = "rgba(17, 17, 17, " + c.alpha + ")";
        }

        ctx.fillText(c.g, c.x, c.y);
      }

      if (!reduceMotion && visible) raf = window.requestAnimationFrame(draw);
    }

    function start() {
      if (raf) return;
      raf = window.requestAnimationFrame(draw);
    }
    function stop() {
      if (!raf) return;
      window.cancelAnimationFrame(raf);
      raf = null;
    }

    size();
    seed();

    if (reduceMotion) {
      draw(0);
      return;
    }

    start();

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        visible = false;
        stop();
      } else {
        visible = true;
        start();
      }
    });

    if (window.IntersectionObserver) {
      new IntersectionObserver(
        function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) start();
          else stop();
        },
        { threshold: 0 }
      ).observe(host);
    }

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        size();
        seed();
      }, 200);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
