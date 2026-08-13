/* =====================================================================
   read.js — the reading layer for case-study pages.

   These pages are long by design: the argument is the product. But a wall of
   prose gives a reader no handholds, so this adds the things that make long
   copy survivable, without touching a word of it:

     1. a reading-progress bar, so the length is known up front
     2. a sticky section nav built from the page's own h2s, with the current
        section marked as you scroll
     3. lead paragraphs set larger, the rest folded behind "Read the detail"
        so the page is skimmable first and complete second
     4. numbers in .facts counting up when they arrive
     5. section reveals on scroll, and a back-to-top that appears when useful

   No dependencies. Everything degrades to plain scrollable HTML.
   ===================================================================== */
(function () {
  "use strict";

  var reduce =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var sections = [].slice.call(document.querySelectorAll("section"));
  var heads = sections
    .map(function (s) {
      return { el: s, h: s.querySelector("h2") };
    })
    .filter(function (x) {
      return x.h;
    });

  /* -------------------------------------------------- progress + nav ---- */
  var prog = document.createElement("div");
  prog.className = "rp";
  prog.innerHTML = '<span class="rp-fill"></span>';
  document.body.appendChild(prog);
  var fill = prog.firstChild;

  var nav = null;
  if (heads.length > 2) {
    nav = document.createElement("nav");
    nav.className = "toc";
    nav.setAttribute("aria-label", "On this page");
    nav.innerHTML =
      '<span class="toc-label">On this page</span><ul>' +
      heads
        .map(function (x, i) {
          if (!x.el.id) x.el.id = "s" + i;
          return (
            '<li><a href="#' + x.el.id + '" data-i="' + i + '">' +
            x.h.textContent.trim() +
            "</a></li>"
          );
        })
        .join("") +
      "</ul>";
    document.body.appendChild(nav);
  }
  var links = nav ? [].slice.call(nav.querySelectorAll("a")) : [];

  var top = document.createElement("button");
  top.className = "totop";
  top.type = "button";
  top.setAttribute("aria-label", "Back to top");
  top.innerHTML = "&#8593;";
  top.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });
  document.body.appendChild(top);

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? window.scrollY / h : 0;
      fill.style.transform = "scaleX(" + Math.min(1, Math.max(0, p)) + ")";
      top.classList.toggle("on", window.scrollY > window.innerHeight * 0.9);

      if (!links.length) return;
      var mark = 0;
      heads.forEach(function (x, i) {
        if (x.el.getBoundingClientRect().top <= window.innerHeight * 0.35) mark = i;
      });
      links.forEach(function (a, i) {
        a.classList.toggle("on", i === mark);
      });
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------ progressive detail --- */
  // A .stack-p block is a run of paragraphs. Keep the first two visible — they
  // carry the point — and fold the rest. Nothing is hidden from search or from
  // anyone who prefers the whole thing: the toggle is a real button and the
  // text stays in the DOM.
  [].slice.call(document.querySelectorAll(".stack-p")).forEach(function (block) {
    var ps = [].slice.call(block.children).filter(function (n) {
      return n.tagName === "P";
    });
    if (ps.length < 3) return;

    ps[0].classList.add("lead-p");
    var rest = ps.slice(2);
    var wrap = document.createElement("div");
    wrap.className = "fold";
    block.insertBefore(wrap, rest[0]);
    rest.forEach(function (p) {
      wrap.appendChild(p);
    });

    var words = rest.reduce(function (n, p) {
      return n + p.textContent.split(/\s+/).length;
    }, 0);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fold-btn";
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML =
      '<span>Read the detail</span><i>' + Math.max(1, Math.round(words / 220)) + " min</i>";
    block.appendChild(btn);

    btn.addEventListener("click", function () {
      var open = wrap.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.querySelector("span").textContent = open ? "Show less" : "Read the detail";
    });
  });

  /* ------------------------------------------------------- count-ups ----- */
  function countUp(el) {
    var raw = el.textContent.trim();
    var m = raw.match(/^(\D*)(\d[\d,]*)(.*)$/);
    if (!m) return;
    var target = parseInt(m[2].replace(/,/g, ""), 10);
    if (!isFinite(target) || target === 0) return;
    var t0 = null;
    function frame(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 900);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = m[1] + Math.round(target * eased) + m[3];
      if (k < 1) requestAnimationFrame(frame);
    }
    el.textContent = m[1] + "0" + m[3];
    requestAnimationFrame(frame);
  }

  /* --------------------------------------------------------- reveals ----- */
  var targets = [].slice.call(
    document.querySelectorAll("section h2, .stack-p, .callout, .facts, .chips, .sim, .pager")
  );
  if (reduce || !window.IntersectionObserver) {
    targets.forEach(function (t) {
      t.classList.add("in");
    });
    [].slice.call(document.querySelectorAll(".fact b")).forEach(function (b) {
      b.classList.add("counted");
    });
    return;
  }

  targets.forEach(function (t) {
    t.classList.add("rv");
  });

  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
        if (e.target.classList.contains("facts")) {
          [].slice
            .call(e.target.querySelectorAll(".fact b"))
            .forEach(function (b, i) {
              setTimeout(function () {
                countUp(b);
              }, i * 90);
            });
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
  );
  targets.forEach(function (t) {
    io.observe(t);
  });
})();
