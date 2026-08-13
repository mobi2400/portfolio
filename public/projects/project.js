/* Shared interactions for the project case-study pages.
   Two components, both driven by a DEMO object the page defines:
   1. pipeline stepper  — click any stage, or press Run to walk it
   2. checker           — pick a rule + a change, see the verdict and its citation
   No dependencies. */

(function () {
  "use strict";

  var D = window.DEMO || {};

  /* ------------------------------------------------------------------ *
   * 1. Pipeline stepper
   * ------------------------------------------------------------------ */
  var track = document.getElementById("track");
  var readout = document.getElementById("readout");

  if (track && readout && D.steps) {
    var steps = D.steps;
    var timer = null;
    var degraded = false;

    steps.forEach(function (s, i) {
      var n = document.createElement("button");
      n.className = "node";
      n.type = "button";
      n.dataset.i = i;
      n.dataset.lane = s.lane || "det";
      n.textContent = s.short || s.title;
      n.setAttribute("aria-label", s.title);
      track.appendChild(n);
    });

    var nodes = Array.prototype.slice.call(track.children);

    function show(i) {
      var s = steps[i];
      nodes.forEach(function (n, j) {
        n.classList.remove("on", "done", "failed", "fellback");
        if (j < i) n.classList.add("done");
        if (j === i) n.classList.add("on");
      });

      var laneTxt = s.lane === "llm" ? "LLM lane" : "Deterministic lane";
      var laneCls = s.lane === "llm" ? "llm" : "det";
      var body = s.text;

      if (degraded && s.onFail) {
        nodes[i].classList.remove("on");
        nodes[i].classList.add(s.onFail.hard ? "failed" : "fellback");
        body = s.onFail.text;
        laneTxt = s.onFail.hard ? "Hard failure" : "Fell back — still returns";
        laneCls = s.onFail.hard ? "llm" : "det";
      }

      readout.innerHTML =
        '<h4>' + esc(s.title) + "</h4>" +
        "<p>" + esc(body) + "</p>" +
        '<span class="lane ' + laneCls + '">' + esc(laneTxt) + "</span>";
    }

    track.addEventListener("click", function (e) {
      var n = e.target.closest(".node");
      if (!n) return;
      stop();
      show(+n.dataset.i);
    });

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      var b = document.getElementById("run");
      if (b) b.textContent = D.runLabel || "Run it";
    }

    var runBtn = document.getElementById("run");
    if (runBtn) {
      runBtn.addEventListener("click", function () {
        if (timer) { stop(); return; }
        var i = 0;
        show(0);
        runBtn.textContent = "Stop";
        timer = setInterval(function () {
          i++;
          if (i >= steps.length) { stop(); return; }
          show(i);
        }, 1100);
      });
    }

    var failBtn = document.getElementById("fail");
    if (failBtn) {
      failBtn.addEventListener("click", function () {
        degraded = !degraded;
        failBtn.textContent = degraded ? (D.failOffLabel || "Restore the model") : (D.failOnLabel || "Break the model");
        failBtn.classList.toggle("solid", degraded);
        var cur = track.querySelector(".on, .failed, .fellback");
        show(cur ? +cur.dataset.i : 0);
      });
    }

    show(0);
  }

  /* ------------------------------------------------------------------ *
   * 2. Checker
   * ------------------------------------------------------------------ */
  var checkBtn = document.getElementById("check");
  if (checkBtn && D.cases) {
    var ruleSel = document.getElementById("rule");
    var changeSel = document.getElementById("change");
    var out = document.getElementById("verdict");

    D.rules.forEach(function (r, i) { ruleSel.appendChild(opt(i, r.label)); });
    D.changes.forEach(function (c, i) { changeSel.appendChild(opt(i, c.label)); });

    function render() {
      var key = ruleSel.value + ":" + changeSel.value;
      var r = D.cases[key] || D.fallbackCase;
      out.className = "verdict " + r.state;
      out.innerHTML =
        '<div class="verdict-label">' + esc(r.headline) + "</div>" +
        (r.cite
          ? '<div class="cite">' + esc(D.rules[ruleSel.value].text) + "<br><b>&#8627; " + esc(r.cite) + "</b></div>"
          : "") +
        '<p class="why">' + esc(r.why) + "</p>";
    }

    checkBtn.addEventListener("click", render);
    ruleSel.addEventListener("change", function () { out.className = "verdict"; out.innerHTML = '<div class="verdict-label" style="color:var(--dim)">Not checked yet</div><p class="why">Pick a rule and a change, then run the check.</p>'; });
    changeSel.addEventListener("change", function () { out.className = "verdict"; out.innerHTML = '<div class="verdict-label" style="color:var(--dim)">Not checked yet</div><p class="why">Pick a rule and a change, then run the check.</p>'; });
  }

  function opt(v, label) {
    var o = document.createElement("option");
    o.value = v; o.textContent = label;
    return o;
  }

  function esc(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();
