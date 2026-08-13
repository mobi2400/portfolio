/***************************************************
 * Flagship section — motion
 *
 * The problem this solves: the section is the longest read on the page, and a
 * wall of prose gives a skimmer no reason to keep going. So the copy is shaped
 * as a daily loop, and the motion makes that loop *happen* as you scroll —
 * the eye follows the line down and the text arrives with it.
 *
 * Three effects:
 *   1. Loop draw — a vertical rule fills from 0 to 100% tied to scroll
 *      position through the section, and each step lights up as the fill
 *      passes its node. Progress is the reader's own scroll, so it can never
 *      run ahead of them or finish before they arrive.
 *   2. Staggered entry — steps and decision cards fade up 90ms apart.
 *   3. Count-up — the two numeric spec values tick to their final value once
 *      the card is on screen, so the eye is pulled to the numbers that carry
 *      the argument.
 *
 * All scroll work is rAF-throttled and reads layout once per frame. Under
 * prefers-reduced-motion everything is simply rendered in its final state.
 ***************************************************/
(function () {
  "use strict";

  function init() {
    var section = document.querySelector("[data-flagship]");
    if (!section) return;

    var loop = section.querySelector("[data-loop]");
    var fill = section.querySelector(".loop-fill");
    var steps = [].slice.call(section.querySelectorAll("[data-loop-step]"));
    var cards = [].slice.call(section.querySelectorAll("[data-dcard]"));
    var fades = [].slice.call(section.querySelectorAll("[data-fade]"));
    var spec = section.querySelector("[data-spec]");

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      steps.concat(cards, fades).forEach(function (el) {
        el.classList.add("is-in");
      });
      if (fill) fill.style.height = "100%";
      if (spec) spec.classList.add("is-in");
      return;
    }

    /* ---- staggered entry ------------------------------------------------ */
    var groups = [steps, cards, fades, spec ? [spec] : []];
    groups.forEach(function (group) {
      if (!group.length) return;
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            var idx = group.indexOf(e.target);
            e.target.style.transitionDelay = Math.min(idx, 6) * 90 + "ms";
            e.target.classList.add("is-in");
            io.unobserve(e.target);
            if (e.target === spec) countUp(spec);
          });
        },
        { threshold: 0.2, rootMargin: "0px 0px -8% 0px" }
      );
      group.forEach(function (el) {
        el.classList.add("is-pending");
        io.observe(el);
      });
    });

    /* ---- count-up on the numeric spec values ---------------------------- */
    function countUp(card) {
      var nums = [].slice.call(card.querySelectorAll("dd.is-num"));
      nums.forEach(function (dd) {
        var text = dd.textContent;
        var match = text.match(/\d+/);
        if (!match) return;
        var target = parseInt(match[0], 10);
        var rest = text.replace(match[0], "%n%");
        var start = performance.now();
        var DUR = 900;
        function tick(now) {
          var t = Math.min(1, (now - start) / DUR);
          // easeOutCubic: fast, then settles — reads as a counter landing.
          var eased = 1 - Math.pow(1 - t, 3);
          dd.textContent = rest.replace("%n%", Math.round(target * eased));
          if (t < 1) window.requestAnimationFrame(tick);
        }
        dd.textContent = rest.replace("%n%", "0");
        window.requestAnimationFrame(tick);
      });
    }

    /* ---- scroll-linked loop draw ---------------------------------------- */
    if (!loop || !fill) return;
    var ticking = false;

    function update() {
      ticking = false;
      var rect = loop.getBoundingClientRect();
      var vh = window.innerHeight;
      // 0 when the loop's top reaches 70% of the viewport, 1 when its bottom
      // passes 45% — i.e. it fills across the span the reader actually reads.
      var startAt = vh * 0.7;
      var endAt = vh * 0.45;
      var total = rect.height + (startAt - endAt);
      var progress = (startAt - rect.top) / total;
      progress = Math.max(0, Math.min(1, progress));
      fill.style.height = (progress * 100).toFixed(2) + "%";

      var reached = rect.top + rect.height * progress;
      steps.forEach(function (st) {
        var node = st.querySelector(".loop-node");
        if (!node) return;
        var nRect = node.getBoundingClientRect();
        st.classList.toggle("is-lit", nRect.top <= reached + 4);
      });
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/***************************************************
 * Regulated AI section — entry motion
 * Same vocabulary as the flagship section (fade up, small stagger, once
 * only). Kept in this file rather than a new one because it is twenty lines
 * and shares the reduced-motion branch.
 ***************************************************/
(function () {
  "use strict";

  function init() {
    var section = document.querySelector("[data-reg]");
    if (!section) return;

    var targets = [].slice.call(
      section.querySelectorAll("[data-reg-fade], [data-reg-block], [data-reg-pipe]")
    );
    if (!targets.length) return;

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion || !window.IntersectionObserver) {
      targets.forEach(function (el) {
        el.classList.add("is-in");
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var idx = targets.indexOf(e.target);
          e.target.style.transitionDelay = Math.min(idx, 4) * 80 + "ms";
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    targets.forEach(function (el) {
      io.observe(el);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/***************************************************
 * Regulated AI — the recall/precision gate, playable
 *
 * The section argues that gating on precision is the wrong call. Rather than
 * asserting it, the reader moves the gate themselves and watches which error
 * they are choosing to buy.
 *
 * The numbers are a fixed illustrative distribution on a 200-contract sample
 * (20 genuinely non-compliant), labelled as such in the markup. They are NOT
 * results from the real system — presenting invented metrics as measurements
 * would contradict the exact argument this section is making.
 ***************************************************/
(function () {
  "use strict";

  var TOTAL_BAD = 20; // non-compliant contracts in the sample
  var MAX_FP = 60; // clean contracts pulled in when the gate is wide open

  function init() {
    var root = document.querySelector("[data-tradeoff]");
    if (!root) return;

    var range = root.querySelector(".tradeoff-range");
    var fnEl = root.querySelector("[data-fn]");
    var fpEl = root.querySelector("[data-fp]");
    var verdict = root.querySelector("[data-verdict]");
    if (!range || !fnEl || !fpEl || !verdict) return;

    function render() {
      var t = Number(range.value) / 100;
      // Monotonic trade: stricter gate -> fewer false positives, more misses.
      var missed = Math.round(TOTAL_BAD * Math.pow(t, 1.4));
      var extra = Math.round(MAX_FP * Math.pow(1 - t, 1.3));

      fnEl.textContent = missed;
      fpEl.textContent = extra;
      root.classList.toggle("is-failing", missed > 0);

      if (missed === 0) {
        verdict.textContent =
          "Nothing non-compliant ships. The cost is " +
          extra +
          " extra reviews — roughly " +
          extra +
          " lawyer-hours. This is the side of the trade I argued for.";
      } else if (missed < 4) {
        verdict.textContent =
          missed +
          " non-compliant contract" +
          (missed === 1 ? "" : "s") +
          " reached the client, to save " +
          (MAX_FP - extra) +
          " reviews. That is the failure the bank is paying to avoid.";
      } else {
        verdict.textContent =
          missed +
          " non-compliant contracts shipped. The review queue looks excellent and the system is worthless.";
      }
      // Paint the filled portion of the track without a second element.
      range.style.setProperty("--pct", range.value + "%");
    }

    range.addEventListener("input", render);
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/***************************************************
 * Selected work — copy-to-clipboard + card entry
 *
 * The install command is the shortest path from "reader" to "user", so it is
 * one tap. Clipboard API with a document.execCommand fallback for non-secure
 * origins (the dev server over plain http, and older mobile browsers).
 ***************************************************/
(function () {
  "use strict";

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    // Fallback: off-screen textarea + execCommand.
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy") ? resolve() : reject();
      } catch (e) {
        reject(e);
      }
      document.body.removeChild(ta);
    });
  }

  function init() {
    var buttons = [].slice.call(document.querySelectorAll("[data-copy]"));
    buttons.forEach(function (btn) {
      var label = btn.querySelector(".cmd-copy-text");
      var original = label ? label.textContent : "";
      var timer = null;

      btn.addEventListener("click", function () {
        copyText(btn.getAttribute("data-copy")).then(
          function () {
            btn.classList.add("is-copied");
            if (label) label.textContent = "Copied";
            window.clearTimeout(timer);
            timer = window.setTimeout(function () {
              btn.classList.remove("is-copied");
              if (label) label.textContent = original;
            }, 1800);
          },
          function () {
            if (label) label.textContent = "Press Ctrl+C";
          }
        );
      });
    });

    // Card entry, same vocabulary as the rest of the page.
    var cards = [].slice.call(document.querySelectorAll("[data-workcard]"));
    if (!cards.length) return;
    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !window.IntersectionObserver) {
      cards.forEach(function (c) {
        c.classList.add("is-in");
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.style.transitionDelay =
            cards.indexOf(e.target) * 90 + "ms";
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" }
    );
    cards.forEach(function (c) {
      c.classList.add("is-pending");
      io.observe(c);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/***************************************************
 * Writing — staggered row entry
 *
 * Rows slide in from the left, 70ms apart, so the index reads as a list being
 * dealt out rather than six blocks appearing at once. Hover behaviour is
 * entirely CSS (a scaleX wipe) — this only decides when a row has arrived.
 ***************************************************/
(function () {
  "use strict";

  function init() {
    var rows = [].slice.call(document.querySelectorAll("[data-essay]"));
    if (!rows.length) return;

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion || !window.IntersectionObserver) {
      rows.forEach(function (r) {
        r.classList.add("is-in");
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.style.transitionDelay = rows.indexOf(e.target) * 70 + "ms";
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.25, rootMargin: "0px 0px -6% 0px" }
    );
    rows.forEach(function (r) {
      r.classList.add("is-pending");
      io.observe(r);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/***************************************************
 * How I work — scroll-driven checklist
 *
 * The rail down the checklist fills with the reader's scroll; as it passes
 * each row, that row's tick draws itself and the counter in the intro ticks
 * up. The list completes because the reader read it — which is the argument
 * the section is making about how the work gets done.
 *
 * One rAF-throttled scroll handler, one layout read per frame, class toggles
 * only when a row's state actually changes.
 ***************************************************/
(function () {
  "use strict";

  function init() {
    var section = document.querySelector("[data-process]");
    if (!section) return;

    var list = section.querySelector("[data-agreement]");
    var fill = section.querySelector(".agree-rail-fill");
    var rows = [].slice.call(section.querySelectorAll("[data-agree]"));
    var fades = [].slice.call(section.querySelectorAll("[data-proc-fade]"));
    var num = section.querySelector("[data-proc-num]");

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion || !window.IntersectionObserver) {
      rows.concat(fades).forEach(function (el) {
        el.classList.add("is-in", "is-lit");
      });
      if (fill) fill.style.height = "100%";
      if (num) num.textContent = String(rows.length);
      return;
    }

    // Entry: rows and intro copy fade up, staggered.
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var group = rows.indexOf(e.target) > -1 ? rows : fades;
          e.target.style.transitionDelay =
            Math.min(group.indexOf(e.target), 6) * 90 + "ms";
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.25, rootMargin: "0px 0px -8% 0px" }
    );
    rows.concat(fades).forEach(function (el) {
      io.observe(el);
    });

    if (!list || !fill) return;

    var intro = section.querySelector(".process-intro");
    var lit = 0;
    var ticking = false;
    var pinned = false;

    /* Hold the intro in view for the length of the checklist.
       position:sticky cannot do this: ScrollSmoother transforms
       #smooth-content, and a transformed ancestor makes sticky resolve
       against that element instead of the viewport. ScrollTrigger pins
       against the real scroll, so it works with the smoother running.
       When pinned, the parallax drift is skipped — ScrollTrigger owns the
       element's transform and the two would fight. */
    if (
      intro &&
      typeof gsap !== "undefined" &&
      typeof ScrollTrigger !== "undefined" &&
      window.matchMedia("(min-width: 1200px)").matches
    ) {
      gsap.registerPlugin(ScrollTrigger);
      pinned = true;
      intro.style.transform = "";
      ScrollTrigger.create({
        trigger: list,
        start: "top top+=140",
        endTrigger: list,
        end: "bottom bottom-=120",
        pin: intro,
        pinSpacing: false,
        invalidateOnRefresh: true,
      });
    }

    function update() {
      ticking = false;
      var rect = list.getBoundingClientRect();
      var vh = window.innerHeight;
      var startAt = vh * 0.72;
      var endAt = vh * 0.42;
      var total = rect.height + (startAt - endAt);
      var progress = Math.max(0, Math.min(1, (startAt - rect.top) / total));
      fill.style.height = (progress * 100).toFixed(2) + "%";

      var reached = rect.top + rect.height * progress;
      var count = 0;
      rows.forEach(function (row) {
        var mark = row.querySelector(".agree-check");
        if (!mark) return;
        var on = mark.getBoundingClientRect().top <= reached + 6;
        if (on) count++;
        if (on !== row.classList.contains("is-lit")) {
          row.classList.toggle("is-lit", on);
        }
      });

      if (num && count !== lit) {
        lit = count;
        num.textContent = String(count);
      }

      // The intro column is much shorter than the checklist beside it, so it
      // used to sit dead still for a whole screen of scrolling and read as a
      // frozen panel. Drifting it slower than the list gives the section
      // depth and makes the scroll legible on both sides.
      if (intro && !pinned) {
        var drift = (progress - 0.5) * 90;
        intro.style.transform = "translate3d(0," + drift.toFixed(1) + "px,0)";
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/***************************************************
 * The stack — diagonal reveal + pointer tilt
 *
 * Entry runs as a wave across the grid: delay is (row + column), not list
 * order, so six cards arrive on a diagonal instead of marching top-left to
 * bottom-right. Inside each card the chips deal themselves in afterwards
 * (CSS nth-child delays).
 *
 * On pointer devices each card tilts toward the cursor — max 6 degrees, set
 * through --rx/--ry so the tilt composes with the entry transform instead of
 * overwriting it. rAF-throttled, one layout read per card per enter.
 ***************************************************/
(function () {
  "use strict";

  var COLS = 3;
  var MAX_TILT = 6;

  function init() {
    var cards = [].slice.call(document.querySelectorAll("[data-stack-card]"));
    if (!cards.length) return;

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion || !window.IntersectionObserver) {
      cards.forEach(function (c) {
        c.classList.add("is-in");
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var i = cards.indexOf(e.target);
          var wave = Math.floor(i / COLS) + (i % COLS); // row + column
          e.target.style.transitionDelay = wave * 90 + "ms";
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.2, rootMargin: "0px 0px -6% 0px" }
    );
    cards.forEach(function (c) {
      io.observe(c);
    });

    if (!window.matchMedia("(hover: hover)").matches) return;

    cards.forEach(function (card) {
      var rect = null;
      var queued = false;
      var px = 0;
      var py = 0;

      function write() {
        queued = false;
        if (!rect) return;
        var x = (px - rect.left) / rect.width - 0.5;
        var y = (py - rect.top) / rect.height - 0.5;
        card.style.setProperty("--ry", (x * MAX_TILT).toFixed(2) + "deg");
        card.style.setProperty("--rx", (-y * MAX_TILT).toFixed(2) + "deg");
      }

      card.addEventListener("pointerenter", function () {
        // Measure once on enter, not on every move.
        rect = card.getBoundingClientRect();
        card.classList.add("is-tilting");
      });
      card.addEventListener(
        "pointermove",
        function (e) {
          px = e.clientX;
          py = e.clientY;
          if (queued) return;
          queued = true;
          window.requestAnimationFrame(write);
        },
        { passive: true }
      );
      card.addEventListener("pointerleave", function () {
        card.classList.remove("is-tilting");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
