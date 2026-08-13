/* =====================================================================
   sim.js — the "see it work" simulator used on every case-study page.

   What it is: a small deterministic run-engine. Each project page defines
   window.DEMO with a list of stages; this renders them as a pipeline you can
   play, pause, step through, scrub by clicking, and re-run with failures
   injected. No dependencies.

   Why it looks like this: a static list of stage names tells a reader the
   shape of a system but not what it does. So each stage carries three extra
   things — the payload going in and coming out, a short run log, and any
   meters it moves. Watching a claim ("every finding is cited") arrive as a
   log line next to the payload that proves it is the whole point of the page.

   Contract (all optional unless marked):
     DEMO.title            headline above the console
     DEMO.runLabel         play button text
     DEMO.failOnLabel      edge-case toggle text
     DEMO.failOffLabel     edge-case toggle text when active
     DEMO.meters           [{ key, label, unit }]  accumulating counters
     DEMO.steps            [required]
       .short              rail label
       .title              stage heading
       .text               what happens, in prose
       .lane               "det" | "llm"   (deterministic or model-backed)
       .ms                 dwell time in ms (default 1400)
       .io                 { in, out }     payload summary
       .log                [ "line", ... ] run log for this stage
       .add                { meterKey: number }  meter deltas
       .onFail             { text, log, hard, io, add }  edge-case branch
   ===================================================================== */
(function () {
  "use strict";

  var D = window.DEMO || {};
  var host = document.getElementById("sim");
  if (!host || !D.steps || !D.steps.length) return;

  var steps = D.steps;
  var meters = D.meters || [];
  var reduce =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = {
    i: -1,
    playing: false,
    degraded: false,
    speed: 1,
    timer: null,
    typer: null,
    elapsed: 0,
    tally: {},
  };

  /* ---------------------------------------------------------------- *
   * markup
   * ---------------------------------------------------------------- */
  host.innerHTML =
    '<div class="sim-top">' +
      '<div class="sim-title">' +
        '<span class="sim-dot" aria-hidden="true"></span>' +
        '<span>' + esc(D.title || "Run it") + "</span>" +
      "</div>" +
      '<div class="sim-ctl">' +
        '<button class="sim-btn solid" id="sim-play" type="button">' + esc(D.runLabel || "Run") + "</button>" +
        '<button class="sim-btn" id="sim-step" type="button">Step</button>' +
        '<button class="sim-btn" id="sim-reset" type="button">Reset</button>' +
        '<button class="sim-btn" id="sim-speed" type="button" aria-label="Playback speed">1&times;</button>' +
        '<button class="sim-btn ghost" id="sim-fail" type="button">' + esc(D.failOnLabel || "Inject a failure") + "</button>" +
      "</div>" +
    "</div>" +
    '<div class="sim-prog" aria-hidden="true"><span id="sim-fill"></span></div>' +
    '<div class="sim-body">' +
      '<ol class="sim-rail" id="sim-rail" role="tablist" aria-label="Pipeline stages"></ol>' +
      '<div class="sim-view">' +
        '<div class="sim-head">' +
          '<h4 id="sim-h">Press ' + esc(D.runLabel || "Run") + "</h4>" +
          '<span class="sim-lane det" id="sim-lane">idle</span>' +
        "</div>" +
        '<p class="sim-text" id="sim-text">Every stage below is a real step in the system. Play it, or click any stage to jump straight to it.</p>' +
        '<div class="sim-io" id="sim-io"></div>' +
        '<div class="sim-log" id="sim-log" aria-live="polite"></div>' +
      "</div>" +
    "</div>" +
    (meters.length ? '<div class="sim-meters" id="sim-meters"></div>' : "") +
    '<div class="sim-legend">' +
      '<i><span class="swatch det"></span> deterministic - always returns</i>' +
      '<i><span class="swatch llm"></span> model-backed - has a declared fallback</i>' +
      '<i class="sim-hint">&larr; &rarr; to move, space to play</i>' +
    "</div>";

  var rail = document.getElementById("sim-rail");
  var fill = document.getElementById("sim-fill");
  var hEl = document.getElementById("sim-h");
  var laneEl = document.getElementById("sim-lane");
  var textEl = document.getElementById("sim-text");
  var ioEl = document.getElementById("sim-io");
  var logEl = document.getElementById("sim-log");
  var metersEl = document.getElementById("sim-meters");
  var playBtn = document.getElementById("sim-play");
  var stepBtn = document.getElementById("sim-step");
  var resetBtn = document.getElementById("sim-reset");
  var speedBtn = document.getElementById("sim-speed");
  var failBtn = document.getElementById("sim-fail");

  steps.forEach(function (s, i) {
    var li = document.createElement("li");
    li.className = "sim-node";
    li.dataset.i = i;
    li.dataset.lane = s.lane || "det";
    li.setAttribute("role", "tab");
    li.setAttribute("tabindex", "-1");
    li.innerHTML =
      '<span class="sim-node-i">' + pad(i + 1) + "</span>" +
      '<span class="sim-node-l">' + esc(s.short || s.title) + "</span>" +
      '<span class="sim-node-s" aria-hidden="true"></span>';
    rail.appendChild(li);
  });
  var nodes = [].slice.call(rail.children);

  if (metersEl) {
    metersEl.innerHTML = meters
      .map(function (m) {
        return (
          '<div class="sim-meter"><b data-meter="' + esc(m.key) + '">0</b>' +
          "<span>" + esc(m.label) + "</span></div>"
        );
      })
      .join("");
  }

  /* ---------------------------------------------------------------- *
   * rendering
   * ---------------------------------------------------------------- */
  function branch(s) {
    return state.degraded && s.onFail ? s.onFail : null;
  }

  function paintMeters() {
    if (!metersEl) return;
    meters.forEach(function (m) {
      var el = metersEl.querySelector('[data-meter="' + m.key + '"]');
      if (!el) return;
      var v = state.tally[m.key] || 0;
      el.textContent = (m.unit === "ms" ? Math.round(v) : v) + (m.unit && m.unit !== "ms" ? m.unit : m.unit === "ms" ? "ms" : "");
    });
  }

  function recount(upto) {
    state.tally = {};
    for (var j = 0; j <= upto; j++) {
      var s = steps[j];
      var b = branch(s);
      var add = (b && b.add) || s.add;
      if (!add) continue;
      Object.keys(add).forEach(function (k) {
        state.tally[k] = (state.tally[k] || 0) + add[k];
      });
    }
    paintMeters();
  }

  function typeLog(lines, instant) {
    clearTimeout(state.typer);
    logEl.innerHTML = "";
    if (!lines || !lines.length) return;
    var k = 0;
    function next() {
      if (k >= lines.length) return;
      var row = document.createElement("div");
      row.className = "sim-line";
      row.innerHTML =
        '<span class="sim-caret">&rsaquo;</span> ' + esc(lines[k]);
      logEl.appendChild(row);
      logEl.scrollTop = logEl.scrollHeight;
      k++;
      if (!instant) state.typer = setTimeout(next, 170 / state.speed);
      else next();
    }
    next();
  }

  function show(i, instant) {
    state.i = i;
    var s = steps[i];
    var b = branch(s);

    nodes.forEach(function (n, j) {
      n.classList.remove("on", "done", "fellback", "failed");
      n.setAttribute("aria-selected", j === i ? "true" : "false");
      n.setAttribute("tabindex", j === i ? "0" : "-1");
      if (j < i) n.classList.add("done");
      if (j === i) n.classList.add(b ? (b.hard ? "failed" : "fellback") : "on");
    });

    fill.style.width = ((i + 1) / steps.length) * 100 + "%";

    hEl.textContent = s.title;
    textEl.textContent = b ? b.text : s.text;

    var lane = b
      ? b.hard
        ? "hard failure"
        : "fell back - still returns"
      : s.lane === "llm"
        ? "model lane"
        : "deterministic lane";
    laneEl.className =
      "sim-lane " + (b ? (b.hard ? "bad" : "warn") : s.lane === "llm" ? "llm" : "det");
    laneEl.textContent = lane;

    var io = (b && b.io) || s.io;
    ioEl.innerHTML = io
      ? '<div class="sim-io-cell"><span>in</span><code>' + esc(io.in) + "</code></div>" +
        '<div class="sim-io-arrow" aria-hidden="true">&rarr;</div>' +
        '<div class="sim-io-cell out"><span>out</span><code>' + esc(io.out) + "</code></div>"
      : "";

    typeLog((b && b.log) || s.log, instant || reduce);
    recount(i);
  }

  /* ---------------------------------------------------------------- *
   * transport
   * ---------------------------------------------------------------- */
  function stop() {
    state.playing = false;
    clearTimeout(state.timer);
    playBtn.textContent = D.runLabel || "Run";
    playBtn.classList.add("solid");
    host.classList.remove("is-playing");
  }

  function play() {
    if (state.i >= steps.length - 1) show(-1 + 1, true);
    state.playing = true;
    host.classList.add("is-playing");
    playBtn.textContent = "Pause";
    playBtn.classList.remove("solid");
    tick();
  }

  function tick() {
    if (!state.playing) return;
    var i = state.i < 0 ? 0 : state.i;
    show(i);
    var dwell = (steps[i].ms || 1400) / state.speed;
    state.timer = setTimeout(function () {
      if (state.i >= steps.length - 1) {
        stop();
        return;
      }
      state.i++;
      tick();
    }, reduce ? 400 : dwell);
  }

  playBtn.addEventListener("click", function () {
    if (state.playing) stop();
    else {
      if (state.i >= steps.length - 1) state.i = -1;
      state.i = state.i < 0 ? 0 : state.i;
      play();
    }
  });

  stepBtn.addEventListener("click", function () {
    stop();
    show(Math.min(steps.length - 1, state.i + 1), true);
  });

  resetBtn.addEventListener("click", function () {
    stop();
    state.i = 0;
    show(0, true);
  });

  speedBtn.addEventListener("click", function () {
    state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 0.5 : 1;
    speedBtn.innerHTML = state.speed + "&times;";
  });

  failBtn.addEventListener("click", function () {
    state.degraded = !state.degraded;
    failBtn.textContent = state.degraded
      ? D.failOffLabel || "Back to a clean run"
      : D.failOnLabel || "Inject a failure";
    failBtn.classList.toggle("on", state.degraded);
    host.classList.toggle("is-degraded", state.degraded);
    show(state.i < 0 ? 0 : state.i, true);
  });

  rail.addEventListener("click", function (e) {
    var n = e.target.closest(".sim-node");
    if (!n) return;
    stop();
    show(+n.dataset.i, true);
  });

  rail.addEventListener("keydown", function (e) {
    var i = state.i < 0 ? 0 : state.i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      stop();
      show(Math.min(steps.length - 1, i + 1), true);
      nodes[state.i].focus();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      stop();
      show(Math.max(0, i - 1), true);
      nodes[state.i].focus();
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      state.playing ? stop() : play();
    }
  });

  show(0, true);

  /* ---------------------------------------------------------------- *
   * autoplay once, when the console is actually on screen
   * ---------------------------------------------------------------- */
  if (!reduce && window.IntersectionObserver) {
    var started = false;
    new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting || started) return;
          started = true;
          play();
        });
      },
      { threshold: 0.45 }
    ).observe(host);
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }
  function esc(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();
