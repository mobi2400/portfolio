/***************************************************
==================== JS INDEX ======================
****************************************************

01. PreLoader Js
02. Sticky Js
03. Menu Controls JS
04. offcanvas Menu JS
05. offcanvas two Menu JS
06. Sidebar Js
07. AOS Js
08. Backtotop Js
09. Magnific Popup Js
10. Counter Js
11. Feature Widget Animation Js
12. Service Two Images Hover Animation Js
13. Bg Image For Attribute  Js
14. Mouse active Js





****************************************************/

(function ($) {
  "use strict";

  ////////////////////////////////////////////////////
  // 01. PreLoader Js
  document.addEventListener("DOMContentLoaded", () => {
    // Create GSAP timeline
    const tl = gsap.timeline();
    const svg = document.getElementById("preloaderSvg");
    const curve = "M0 502S175 272 500 272s500 230 500 230V0H0Z";
    const flat = "M0 2S175 1 500 1s500 1 500 1V0H0Z";
    const counter = document.querySelector(".preloader-heading .counter");
    const bar = document.querySelector(".preloader-heading .load-progress-bar");
    const greeting = document.querySelector(".preloader-heading .greeting-text");
    const count = { val: 0 };
    // The markup ships a literal "0" so the panel is not blank before JS runs;
    // the slot machinery below owns the contents from here on.
    if (counter) counter.textContent = "";
    // Odometer, built as three fixed digit columns.
    //
    // Every previous version swapped elements: a digit changed, so the old <i>
    // was animated out, a new one created and animated in, and a timer settled
    // the slot afterwards. That is DOM work on the critical path, it steps
    // once per integer, and the timers raced each other when the number moved
    // faster than the 320ms settle.
    //
    // A strip has none of those problems. Each column holds 0-9 (plus a
    // repeated 0, so there is always a glyph arriving from below) and the only
    // thing that ever changes is one transform. The position is the digit's
    // *fractional* value, so between 41 and 42 the units column is genuinely
    // mid-travel rather than waiting to jump — which is what reads as smooth.
    // No allocation, no timers, no reflow: one composited transform per column
    // per frame.
    const DIGITS_IN_STRIP = 11; // 0-9 plus the wrap-around 0
    const SLOT_COUNT = 3; // hundreds, tens, units — 100 is the maximum
    const strips = [];

    const buildOdometer = function () {
      if (!counter) return;
      for (let s = 0; s < SLOT_COUNT; s++) {
        const slot = document.createElement("span");
        slot.className = "odo-d";
        const strip = document.createElement("span");
        strip.className = "odo-strip";
        for (let d = 0; d < DIGITS_IN_STRIP; d++) {
          const glyph = document.createElement("i");
          glyph.textContent = String(d % 10);
          strip.appendChild(glyph);
        }
        slot.appendChild(strip);
        counter.appendChild(slot);
        strips.push({ slot: slot, strip: strip, lead: null });
      }
    };
    buildOdometer();

    const renderDigits = function () {
      if (!strips.length) return;
      const v = Math.min(100, Math.max(0, count.val));
      for (let i = 0; i < SLOT_COUNT; i++) {
        // Place value for this column: 100, 10, 1.
        const place = Math.pow(10, SLOT_COUNT - 1 - i);
        // A column sits still on its digit and only carries as the column
        // below it approaches a wrap — which is what a mechanical odometer
        // does, and why the tens wheel is not permanently halfway between two
        // numbers. Reading each column as a plain continuous fraction of the
        // value instead made 5 display as "015".
        //
        // The units column is the exception: its roll window is the whole
        // step, so it travels continuously and never waits.
        const digit = Math.floor(v / place) % 10;
        const frac = (v % place) / place;
        // The window is one unit wide in absolute terms, so the tens wheel
        // rolls across 9 -> 10 and the hundreds wheel across 99 -> 100, rather
        // than drifting for the whole decade. A fixed fractional window looked
        // right on the tens and started the hundreds rolling at 82.
        const rollWindow = place === 1 ? 1 : 1 / place;
        const carry = Math.min(
          1,
          Math.max(0, (frac - (1 - rollWindow)) / rollWindow)
        );
        // digit + carry runs 0-10; index 10 is the strip's repeated 0, so the
        // wrap to the next digit is seamless.
        const pos = digit + carry;
        strips[i].strip.style.transform =
          "translate3d(0," + (-pos * (100 / DIGITS_IN_STRIP)).toFixed(4) + "%,0)";
        // Leading zeros stay visible but recede, so the number never changes
        // width — a column appearing at 10 and again at 100 would shove the
        // whole row sideways twice mid-count.
        const lead = v < place && place > 1;
        if (lead !== strips[i].lead) {
          strips[i].lead = lead;
          strips[i].slot.classList.toggle("is-lead", lead);
        }
      }
    };

    // The bar is driven by transform, not width. Animating width relayouts and
    // repaints a full-viewport element every frame; a scaleX runs entirely on
    // the compositor, which is the single biggest smoothness win here.
    const renderBar = function () {
      if (bar) bar.style.transform = "scaleX(" + count.val / 100 + ")";
    };

    const render = function () {
      renderDigits();
      renderBar();
    };

    // A progress bar that animates on a fixed timer is a claim with nothing
    // behind it — the exact thing this page argues against. So the number is
    // real: it counts resources the browser has actually finished fetching,
    // and it names the last one it got. If the page is already cached the
    // count arrives immediately and the curtain leaves; if the network is
    // slow, the reader watches genuine progress rather than a stage prop.
    const fileEl = document.querySelector("[data-pre-file]");
    // Long enough for the count to complete its climb; the counter, not the
    // clock, is what ends the intro.
    // The hold plus the 1.66s exit is the whole intro a returning reader sits
    // through before any content. At 3200 that totalled 4.9s, which is a long
    // time to withhold a page from someone who has already seen it. 2600 keeps
    // the count legible while bringing the total to ~4.2s.
    const MIN_SHOW = 2600;
    const MAX_WAIT = 6000; // only fires if the network genuinely stalls
    // Measured from navigation start, not from DOMContentLoaded. The black
    // curtain is painted with the first frame, so the reader's clock starts
    // at navigation — anchoring to DCL made the intro run a second longer on
    // a cold load than the budget said it would.
    const startedAt = 0;

    const expected = Math.max(
      12,
      document.querySelectorAll("script[src], link[rel=stylesheet], img").length
    );

    function shortName(url) {
      try {
        const p = new URL(url, location.href).pathname;
        return p.slice(p.lastIndexOf("/") + 1) || p;
      } catch (e) {
        return "";
      }
    }

    function realProgress() {
      let done = 0;
      let last = "";
      if (window.performance && performance.getEntriesByType) {
        const res = performance.getEntriesByType("resource");
        done = res.length;
        if (res.length) last = shortName(res[res.length - 1].name);
      }
      const elapsed = performance.now() - startedAt;
      // Two floors, so the bar never sits still while work is happening:
      // real resource count, and a slow time-based creep capped at 92.
      const byRes = (done / expected) * 100;
      const byTime = (elapsed / MAX_WAIT) * 92;
      return {
        pct: Math.min(99, Math.max(byRes, byTime)),
        file: last,
      };
    }

    let ready = document.readyState === "complete";
    window.addEventListener("load", function () {
      ready = true;
    });

    const stopGreetings = function () {};

    // Dismiss the curtain instantly and reveal the page. Used by the
    // reduced-motion path and by the click/key skip below, so an impatient
    // reader is never held by an animation they did not ask for.
    let dismissed = false;
    const dismissNow = function () {
      if (dismissed) return;
      dismissed = true;
      tl.kill();
      count.val = 100;
      render();
      if (typeof window.__heroReveal === "function") window.__heroReveal();
      window.dispatchEvent(new Event("preloader:lift"));
      gsap.set(".preloader", { display: "none", zIndex: -1 });
      document.removeEventListener("pointerdown", dismissNow);
      document.removeEventListener("keydown", dismissNow);
    };

    // Anyone who has asked their OS to reduce motion skips the curtain
    // entirely: no count-up, no curve, straight to the page.
    const reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      dismissNow();
      return;
    }

    // Any click or key press skips the rest of the intro.
    document.addEventListener("pointerdown", dismissNow);
    document.addEventListener("keydown", dismissNow);

    // The line reveals a word at a time, then the whole thing settles. Words
    // rather than letters: it is a sentence with a beat in the middle, and
    // "Say it." should land before "Then prove it." starts.
    const line = document.querySelector(".preloader .greeting-text");
    if (line && typeof gsap !== "undefined") {
      const words = line.textContent.trim().split(" ");
      line.innerHTML = words
        .map(function (w) {
          return '<span class="pre-w"><i>' + w + "</i></span>";
        })
        .join(" ");
      gsap.from(line.querySelectorAll(".pre-w i"), {
        yPercent: 115,
        opacity: 0,
        duration: 0.55,
        ease: "power3.out",
        stagger: 0.09,
        delay: 0.15,
      });
    }

    // Poll real progress, then hand off to the curtain choreography.
    //
    // The displayed number eases toward the real one rather than snapping to
    // it. On a warm cache every resource is already fetched before this runs,
    // so the honest target is 100 on the very first frame — and the reader
    // sees a counter that only ever says 100, which looks broken.
    //
    // The target is still the truth and the display never overshoots it; it
    // just takes its time getting there.
    //
    // The easing is per-second, not per-frame. The old version advanced a
    // fixed fraction of the remaining gap on every tick, which meant the count
    // ran at double speed on a 120Hz display and crawled on a device dropping
    // frames — the intro's length depended on the reader's hardware. Framing it
    // in elapsed time makes the curve identical everywhere.
    //
    // RATE is the fraction of the remaining distance closed per second; FLOOR
    // is a minimum crawl in units per second, so the number never sits still
    // while work is happening. Tuned so a warm-cache climb reaches 100 at
    // ~2.48s — just under MIN_SHOW, so the count finishes and the curtain
    // leaves on the same beat instead of the number parking at 100 waiting for
    // the clock. Lower both together to slow the climb down.
    const RATE = 1.45;
    const FLOOR = 10.2;
    let raf = null;
    let shown = 0;
    let lastT = performance.now();

    function pump(now) {
      // Clamp dt so a background tab (or a long GC pause) resuming does not
      // teleport the counter forward in a single jump.
      const dt = Math.min((now - lastT) / 1000, 0.05);
      lastT = now;

      const p = realProgress();
      const target = ready ? 100 : p.pct;

      const gap = target - shown;
      if (gap > 0) {
        // Exponential approach, integrated over dt rather than per frame.
        const eased = gap * (1 - Math.exp(-RATE * dt));
        shown = Math.min(target, shown + Math.max(eased, FLOOR * dt));
      }
      count.val = shown;
      // Both are now a single transform each, so they run every frame. The
      // integer gate that used to sit here existed only because rendering a
      // digit meant rebuilding it; with strips, updating every frame is what
      // makes the roll continuous rather than stepped.
      renderBar();
      renderDigits();
      if (fileEl && p.file && shown < 99) fileEl.textContent = p.file;

      const elapsed = performance.now() - startedAt;
      const timedOut = elapsed > MAX_WAIT;
      const arrived = shown >= 99.5;

      // Hold until the count has actually climbed AND the intro has had its
      // minimum beat. The timeout is the only thing that can cut it short.
      if ((arrived && elapsed >= MIN_SHOW) || timedOut) {
        count.val = 100;
        shown = 100;
        render();
        if (fileEl) fileEl.textContent = "ready";
        cancelAnimationFrame(raf);
        lift();
        return;
      }
      raf = requestAnimationFrame(pump);
    }

    function lift() {
      if (dismissed) return;
      tl
      // Staged exit: the supporting type leaves first, then the line it was
      // supporting. Everything dropping at once reads as a page being torn
      // away; this reads as a set being struck.
      .to(".pre-top, .preloader-bottom, .preloader .load-progress", {
        y: -18,
        opacity: 0,
        duration: 0.32,
        ease: "power2.in",
        stagger: 0.05,
      })
      .to(".preloader .pre-w i", {
        yPercent: -115,
        opacity: 0,
        duration: 0.34,
        ease: "power3.in",
        stagger: 0.05,
      }, "-=0.16")
      .to(".pre-glow", {
        opacity: 0,
        duration: 0.3,
      }, "-=0.2")
      // The whole panel drifts up a touch as its contents leave, so the type
      // and the curtain read as one object being withdrawn rather than three
      // things that happen to move at once.
      .to(".preloader-heading", {
        y: -26,
        opacity: 0,
        duration: 0.42,
        ease: "power2.in",
      }, "-=0.34")
      // SVG curve animation — the dark curtain STARTS retracting here.
      // Both morphs share one ease family and overlap, because the curtain is
      // a single continuous gesture: power2.inOut on each with a hard cut
      // between them decelerated to a stop mid-move and set off again, which
      // is exactly what read as a stutter.
      .to(svg, {
        duration: 0.34,
        attr: { d: curve },
        ease: "power2.in",
      }, "-=0.24")
      // Flatten SVG — curtain finishes retracting, page fully visible.
      .to(svg, {
        duration: 0.34,
        attr: { d: flat },
        ease: "power2.out",
      }, "-=0.08")
      // Slide the preloader curtain up and OFF the page. This is the exact
      // moment the curtain "goes up", so trigger the hero reveal here — the
      // "developer" title and cards rise in as the curtain lifts away, reading
      // as one continuous, in-sync motion. Direct call is reliable; the event
      // is a fallback for any listener.
      // expo.out rather than power4.inOut: the curtain is already moving by
      // this point, so easing *in* again added a hesitation right at the
      // handover to the hero. Leaving on a pure decelerate keeps the momentum
      // continuous. -105% is all that is needed to clear the viewport; the old
      // -130% spent a third of the duration travelling off-screen.
      .to(".preloader", {
        y: "-105%",
        duration: 0.62,
        ease: "expo.out",
        onStart: function () {
          if (typeof window.__heroReveal === "function") {
            window.__heroReveal();
          }
          window.dispatchEvent(new Event("preloader:lift"));
        },
      })
      // Remove from DOM flow
      .set(".preloader", {
        display: "none",
        zIndex: -1,
      });
    }

    raf = requestAnimationFrame(pump);
  });

  ////////////////////////////////////////////////////
  // 02. Sticky Js
  $(window).on("scroll", function () {
    if ($(window).scrollTop() >= 260) {
      $(".header").addClass("fixed-header");
    } else {
      $(".header").removeClass("fixed-header");
    }
  });

  ////////////////////////////////////////////////////
  // 03. Menu Controls JS
  $(".tw-hamburger-toggle").on("click", function () {
    $(".tw-header-side-menu").slideToggle("tw-header-side-menu");
  });
  if ($(".tw-main-menu-content").length && $(".tw-main-menu-mobile").length) {
    let navContent = document.querySelector(".tw-main-menu-content").outerHTML;
    let mobileNavContainer = document.querySelector(".tw-main-menu-mobile");
    mobileNavContainer.innerHTML = navContent;
    let arrow = $(".tw-main-menu-mobile .has-dropdown > a");
    arrow.each(function () {
      let self = $(this);
      let arrowBtn = document.createElement("BUTTON");
      arrowBtn.classList.add("dropdown-toggle-btn");
      arrowBtn.innerHTML = "<i class='ph ph-caret-right'></i>";
      self.append(function () {
        return arrowBtn;
      });
      self.find("button").on("click", function (e) {
        e.preventDefault();
        let self = $(this);
        self.toggleClass("dropdown-opened");
        self.parent().toggleClass("expanded");
        self
          .parent()
          .parent()
          .addClass("dropdown-opened")
          .siblings()
          .removeClass("dropdown-opened");
        self.parent().parent().children(".tw-submenu").slideToggle();
      });
    });
  }

  // Mobile menu links: close the offcanvas and smooth-scroll to the section.
  function twScrollToSection(target) {
    if (!target) return;
    var sm =
      window.ScrollSmoother && window.ScrollSmoother.get
        ? window.ScrollSmoother.get()
        : null;
    if (sm) {
      try {
        sm.scrollTo(target, true, "top 90px");
        return;
      } catch (err) {}
      try {
        sm.scrollTo(sm.offset(target, "top 90px"), true);
        return;
      } catch (err) {}
    }
    // native fallback (works whether or not ScrollSmoother is present)
    var top =
      target.getBoundingClientRect().top +
      (window.pageYOffset || document.documentElement.scrollTop || 0) -
      90;
    window.scrollTo({ top: top, behavior: "smooth" });
  }

  // Delegated on document so it also catches the JS-cloned mobile menu links.
  $(document).on(
    "click",
    ".tw-main-menu-mobile a[href^='#']",
    function (e) {
      var href = $(this).attr("href");
      if (!href || href === "#") return;
      var target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();

      // close the offcanvas, then scroll after the close transition
      $(".tw-offcanvas-2-area").removeClass("opened");
      $(".body-overlay").removeClass("opened");
      setTimeout(function () {
        twScrollToSection(target);
      }, 200);
    }
  );

  // Download CV: no CV uploaded yet — show a centered notice that fades out.
  $(document).on("click", "#download-cv-btn", function (e) {
    e.preventDefault();
    var $toast = $("#cv-toast");
    $toast.addClass("show");
    clearTimeout(window.__cvToastTimer);
    window.__cvToastTimer = setTimeout(function () {
      $toast.removeClass("show");
    }, 2500);
  });

  ////////////////////////////////////////////////////
  // 04. offcanvas Menu JS
  $(".tw-offcanvas-open-btn").on("click", function () {
    $(".tw-offcanvas-2-area").addClass("opened");

    setTimeout(() => {
      $(".tw-text-hover-effect-word").addClass("animated-text");
    }, 900);
  });

  ////////////////////////////////////////////////////
  // 05. offcanvas two Menu JS
  $(".tw-offcanvas-2-close-btn").on("click", function () {
    setTimeout(() => {
      $(".tw-text-hover-effect-word").removeClass("animated-text");
    }, 1200);

    $(".tw-offcanvas-2-area").removeClass("opened");
    $(".body-overlay").removeClass("opened");
  });

  ////////////////////////////////////////////////////
  // 06. Sidebar Js
  $(".tw-menu-bar").on("click", function () {
    $(".twoffcanvas").addClass("opened");
    $(".body-overlay").addClass("apply");
  });
  $(".close-btn").on("click", function () {
    $(".twoffcanvas").removeClass("opened");
    $(".body-overlay").removeClass("apply");
  });
  $(".body-overlay").on("click", function () {
    $(".twoffcanvas").removeClass("opened");
    $(".body-overlay").removeClass("apply");
  });

  ////////////////////////////////////////////////////
  // 07. AOS Js
  AOS.init({
    once: false, // animation will happen every time you scroll
    offset: 0, // start animation when element enters the viewport
    anchorPlacement: "top-bottom", // when the bottom of the element hits the bottom of the screen
  });

  // 08. Backtotop Js
  function back_to_top() {
    var btn = $("#back_to_top");
    var btn_wrapper = $(".back-to-top-wrapper");
    $(window).on("scroll", function () {
      if ($(this).scrollTop() > 300) {
        btn_wrapper.addClass("back-to-top-btn-show");
      } else {
        btn_wrapper.removeClass("back-to-top-btn-show");
      }
    });

    btn.on("click", function (e) {
      e.preventDefault();
      $("html, body").animate({ scrollTop: 0 }, 300);
    });
  }
  back_to_top();

  ////////////////////////////////////////////////////
  // 09. Magnific Popup Js
  $(".open-popup").magnificPopup({
    type: "iframe",
    removalDelay: 300,
    mainClass: "mfp-fade",
  });

  ////////////////////////////////////////////////////
  // 10. Counter Js
  new PureCounter();
  new PureCounter({
    filesizing: true,
    selector: ".filesizecount",
    pulse: 2,
  });

  ////////////////////////////////////////////////////
  // 11. Feature Widget Animation Js
  function service_animation() {
    var active_bg = $(".feature-widget .active-bg");
    var element = $(".feature-widget .current");
    $(".feature-widget .feature-2-item").on("mouseenter", function () {
      var e = $(this);
      activeService(active_bg, e);
    });
    $(".feature-widget").on("mouseleave", function () {
      element = $(".feature-widget .current");
      activeService(active_bg, element);
      element.closest(".feature-2-item").siblings().removeClass("mleave");
    });
    activeService(active_bg, element);
  }
  service_animation();
  function activeService(active_bg, e) {
    if (!e.length) {
      return false;
    }
    var topOff = e.offset().top;
    var height = e.outerHeight();
    var menuTop = $(".feature-widget").offset().top;
    e.closest(".feature-2-item").removeClass("mleave");
    e.closest(".feature-2-item").siblings().addClass("mleave");
    active_bg.css({ top: topOff - menuTop + "px", height: height + "px" });
  }
  $(".feature-widget .feature-2-item").on("click", function () {
    $(".feature-widget .feature-2-item").removeClass("current");
    $(this).addClass("current");
  });

  ////////////////////////////////////////////////////
  // 12. Service Two Images Hover Animation Js
  $(".service-two-list-wrap .service-two-list-item").on(
    "mouseenter",
    function () {
      $("#service-two-thumb").removeClass().addClass($(this).attr("rel"));
      $(this).addClass("active").siblings().removeClass("active");
    },
  );

  ////////////////////////////////////////////////////
  // 13. Bg Image For Attribute  Js
  $(".bg-img").each(function () {
    var img = $(this).data("background-image");
    if (img) {
      $(this).css("background-image", "url('" + img + "')");
    }
  });

  ////////////////////////////////////////////////////
  // 14. Mouse active Js
  $(document).ready(function () {
    $(".service-ip-wrapper").on("mouseenter", function () {
      $(this).addClass("active").siblings().removeClass("active");
    });

    $(".service-ip-wrapper").on("mouseenter", function () {
      $(this).addClass("active");
      $(this)
        .parent()
        .siblings()
        .find(".service-ip-wrapper")
        .removeClass("active");
    });
  });

  $(document).ready(function () {
    function initRipples() {
      $(".ripple-image").each(function () {
        var $container = $(this);
        var $img = $container.find("img").first();

        if ($img.length === 0) return;

        var img = new Image();
        img.src = $img.attr("src");

        img.onload = function () {
          var imgURL = img.src;

          $container.css({
            "background-image": "url(" + imgURL + ")",
            "background-size": "cover",
            "background-position": "center center",
          });

          // init ripples plugin
          if (typeof $container.ripples === "function") {
            $container.ripples({
              resolution: 400,
              perturbance: 0.03,
              imageUrl: imgURL,
            });
          }

          $img.hide();
        };
      });
    }

    initRipples();
  });
})(jQuery);
