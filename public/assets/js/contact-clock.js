/***************************************************
 * Contact — live local time and overlap
 *
 * The page tells an overseas reader it is "open to remote with UK / EU / SG
 * overlap". That is an assertion until they can see it. This shows the real
 * time in Bengaluru right now, and what that is where they are, so the
 * overlap is a fact on screen rather than a promise.
 *
 * Uses Intl with an explicit IST zone, so it is correct regardless of the
 * visitor's own clock or timezone.
 ***************************************************/
(function () {
  "use strict";

  function fmt(tz) {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: tz,
      }).format(new Date());
    } catch (e) {
      return null;
    }
  }

  function init() {
    var root = document.querySelector("[data-clock]");
    if (!root) return;
    var now = root.querySelector("[data-clock-now]");
    var overlap = root.querySelector("[data-clock-overlap]");
    if (!now) return;

    function tick() {
      var ist = fmt("Asia/Kolkata");
      if (!ist) {
        root.style.display = "none";
        return;
      }
      now.textContent = ist + " in Bengaluru — usually working";

      if (!overlap) return;
      var parts = [];
      var zones = [
        ["London", "Europe/London"],
        ["Berlin", "Europe/Berlin"],
        ["Singapore", "Asia/Singapore"],
      ];
      zones.forEach(function (z) {
        var t = fmt(z[1]);
        if (t) parts.push(t + " " + z[0]);
      });
      // The visitor's own zone last, if it is not already one of the above.
      try {
        var mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (
          mine &&
          mine !== "Asia/Kolkata" &&
          !zones.some(function (z) {
            return z[1] === mine;
          })
        ) {
          var t = fmt(mine);
          if (t) parts.push(t + " your time");
        }
      } catch (e) {
        /* no-op: the three fixed zones are enough */
      }
      overlap.textContent = parts.join("  ·  ");
    }

    tick();
    window.setInterval(tick, 30000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
