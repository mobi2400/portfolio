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
    // Odometer: only the digits that actually changed are re-rendered, each
    // one sliding up behind its own mask. Rewriting the whole string every
    // frame made all three digits flicker together, which reads as noise.
    let lastDigits = null;
    const render = function () {
      const v = Math.round(count.val);
      if (counter) {
        const digits = String(v).split("");
        if (!lastDigits || lastDigits.length !== digits.length) {
          counter.innerHTML = digits
            .map(function (d) {
              return '<span class="odo-d"><i>' + d + "</i></span>";
            })
            .join("");
        } else {
          const slots = counter.querySelectorAll(".odo-d");
          digits.forEach(function (d, i) {
            if (lastDigits[i] === d || !slots[i]) return;
            const outgoing = slots[i].querySelector("i:not(.in)");
            const incoming = document.createElement("i");
            incoming.className = "in";
            incoming.textContent = d;
            if (outgoing) outgoing.className = "out";
            slots[i].appendChild(incoming);
            window.setTimeout(function () {
              slots[i].innerHTML = "<i>" + d + "</i>";
            }, 320);
          });
        }
        lastDigits = digits;
      }
      if (bar) bar.style.width = count.val + "%";
    };

    // A progress bar that animates on a fixed timer is a claim with nothing
    // behind it — the exact thing this page argues against. So the number is
    // real: it counts resources the browser has actually finished fetching,
    // and it names the last one it got. If the page is already cached the
    // count arrives immediately and the curtain leaves; if the network is
    // slow, the reader watches genuine progress rather than a stage prop.
    const fileEl = document.querySelector("[data-pre-file]");
    // Budget for the whole intro is ~2.4s. The curtain choreography below
    // costs about 1.15s of that, so the readable hold is the remainder —
    // measure the total, not this number, when tuning.
    // Long enough for the count to complete its climb; the counter, not the
    // clock, is what ends the intro now.
    const MIN_SHOW = 3200;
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
    // just takes its time getting there. Ease 2.2% of the remaining distance
    // per frame with a 0.16 floor: roughly four seconds from 0 to 100, which
    // is slow enough that the digits read as counting rather than blurring.
    let raf = null;
    let shown = 0;

    function pump() {
      const p = realProgress();
      const target = ready ? 100 : p.pct;

      const gap = target - shown;
      if (gap > 0) {
        shown = Math.min(target, shown + Math.max(gap * 0.022, 0.16));
      }
      count.val = shown;
      render();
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
      // SVG curve animation — the dark curtain STARTS retracting here.
      .to(svg, {
        duration: 0.26,
        attr: { d: curve },
        ease: "power2.inOut",
      }, "-=0.12")
      // Flatten SVG — curtain finishes retracting, page fully visible.
      .to(svg, {
        duration: 0.3,
        attr: { d: flat },
        ease: "power2.inOut",
      })
      // Slide the preloader curtain up and OFF the page. This is the exact
      // moment the curtain "goes up", so trigger the hero reveal here — the
      // "developer" title and cards rise in as the curtain lifts away, reading
      // as one continuous, in-sync motion. Direct call is reliable; the event
      // is a fallback for any listener.
      .to(".preloader", {
        y: "-130%",
        duration: 0.5,
        ease: "power4.inOut",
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
