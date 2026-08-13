/***************************************************
 * Hero Intro
 * A single GSAP timeline drives EVERY hero element — the "developer"
 * title (letter-by-letter), the portrait (rising from the bottom), and
 * the three info cards (Hello / center title / stats). It starts the
 * instant the preloader curtain begins lifting, so the loading screen
 * and the whole hero reveal read as one continuous, in-sync motion.
 * (The cards used to animate independently via AOS, which fired while
 * the curtain was still up — that's why they looked out of sync.)
 ***************************************************/
(function () {
  "use strict";

  function init() {
    if (typeof gsap === "undefined") return;

    var title = document.querySelector(".banner-three-title");
    // Split the visible word ONLY. The <h1> also carries a clipped .seo-only
    // clause naming the role and city, and SplitText counts every character it
    // is handed — including the ~130 invisible ones, which stretched the title
    // timeline past 7s and left the portrait waiting on a word that had visibly
    // finished long before.
    var titleWord = title ? title.querySelector(".hero-word") || title : null;
    // Animate the portrait image itself, NOT the .banner-three-man wrapper —
    // the wrapper relies on a translateX(-50%) centering transform that GSAP
    // would overwrite, shifting the image sideways.
    var man = document.querySelector(".banner-three-portrait");
    // The three info cards, animated in one coordinated stagger.
    // The two prose cards, animated in one coordinated stagger. The evidence
    // column (.banner-three-right) is deliberately NOT here — its tiles animate
    // themselves below, and fading a parent and its children separately
    // multiplies the two opacities into a muddy double-fade.
    var cards = gsap.utils.toArray([
      ".banner-three-left",
      ".banner-three-center",
    ]);
    // The three evidence tiles animate individually, after their column has
    // landed — the reader's eye is walked down the proof one number at a time
    // rather than being handed all three at once.
    var proofTiles = gsap.utils.toArray(".hero-proof-tile");
    // The decorative line/curve shape at the bottom of the hero. It's centered
    // with translateX(-50%), so only ever fade it (autoAlpha) — never move it,
    // or GSAP would overwrite that centering transform.
    var lineShape = document.querySelector(".banner-three-line-shape");
    if (!title && !man && !cards.length && !lineShape && !proofTiles.length) return;

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Reduced motion: make sure everything is simply visible, no movement.
    if (reduceMotion) {
      if (title) gsap.set(title, { autoAlpha: 1 });
      if (man) gsap.set(man, { autoAlpha: 1, y: 0 });
      if (cards.length) gsap.set(cards, { autoAlpha: 1, y: 0 });
      if (proofTiles.length) gsap.set(proofTiles, { autoAlpha: 1, y: 0 });
      if (lineShape) gsap.set(lineShape, { autoAlpha: 1 });
      return;
    }

    // Split the title into characters (fall back to a whole-word fade if
    // SplitText isn't available for any reason).
    var chars = null;
    if (titleWord && typeof SplitText !== "undefined") {
      var split = new SplitText(titleWord, { type: "chars" });
      chars = split.chars;
      // Reveal in place on the same line — a small slide from the left, no
      // vertical motion, so letters appear left → right.
      gsap.set(chars, { autoAlpha: 0, x: -24 });
      gsap.set(title, { autoAlpha: 1 });
    } else if (title) {
      gsap.set(title, { autoAlpha: 0, x: -24 });
    }

    // Portrait starts lower and transparent, ready to rise from the bottom.
    if (man) gsap.set(man, { yPercent: 18, autoAlpha: 0 });

    // Cards start slightly lower and transparent.
    if (cards.length) gsap.set(cards, { y: 45, autoAlpha: 0 });

    // Evidence tiles start slightly lower, and hidden.
    if (proofTiles.length) gsap.set(proofTiles, { y: 24, autoAlpha: 0 });

    // Line shape starts hidden — fade only, no movement (see note above).
    if (lineShape) gsap.set(lineShape, { autoAlpha: 0 });

    function play() {
      // The portrait used to take 1.3s and start 0.9s in, so it landed 2.2s
      // after the curtain lifted — long after the word and cards had settled.
      // That read as a second, unrelated animation rather than one reveal.
      // It now moves with the rest and the whole hero settles in ~1.1s.
      var IMG_DUR = 0.7;
      var tl = gsap.timeline();

      // 1) The "developer" title reveals FIRST — one letter at a time on the
      //    same line, clearly left to right (positive stagger = first char →
      //    last char). A small per-letter duration + a larger stagger makes the
      //    cascade read as sequential rather than all-at-once.
      var CHAR_DUR = 0.3;
      var CHAR_STAGGER = 0.05;
      var TITLE_DUR = 0.8;
      // The portrait rises only after the whole word has landed.
      var AFTER_TITLE_GAP = 0.05;
      // The reveal now fires exactly as the curtain slides up and off the page
      // (see main.js), so only a tiny lead is needed for the letters to start
      // appearing right as the curtain clears the hero.
      var LEAD = 0.15;
      if (chars) {
        TITLE_DUR = (chars.length - 1) * CHAR_STAGGER + CHAR_DUR;
        // The portrait is gated on TITLE_DUR, so a longer word must never be
        // able to push the reveal into the seconds. Past ~1.2s the cascade
        // stops reading as one word arriving and starts feeling like a wait.
        var MAX_TITLE_DUR = 1.2;
        if (TITLE_DUR > MAX_TITLE_DUR) {
          CHAR_STAGGER = (MAX_TITLE_DUR - CHAR_DUR) / (chars.length - 1);
          TITLE_DUR = MAX_TITLE_DUR;
        }
        tl.to(
          chars,
          {
            x: 0,
            autoAlpha: 1,
            duration: CHAR_DUR,
            ease: "power2.out",
            stagger: CHAR_STAGGER,
          },
          LEAD
        );
      } else if (title) {
        tl.to(
          title,
          { x: 0, autoAlpha: 1, duration: TITLE_DUR, ease: "power2.out" },
          LEAD
        );
      }

      var IMG_START = LEAD + TITLE_DUR + AFTER_TITLE_GAP;

      // 2) ONLY after the whole word has fully appeared, the portrait rises from
      //    the bottom and loads in.
      if (man) {
        tl.to(
          man,
          { yPercent: 0, autoAlpha: 1, duration: IMG_DUR, ease: "power3.out" },
          IMG_START
        );
      }

      // All the other hero elements (the info cards) fade in the moment the
      // title STARTS appearing — everything except the portrait arrives
      // together with the text.
      if (cards.length) {
        tl.to(
          cards,
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.1,
          },
          LEAD
        );
      }

      // Then the evidence: one tile at a time, 80ms apart. Duration and easing
      // are the Standard scroll-reveal tier (400-600ms, power2.out) so the
      // proof arrives with the same weight as everything else, not as a
      // separate flourish.
      if (proofTiles.length) {
        tl.to(
          proofTiles,
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.5,
            ease: "power2.out",
            stagger: 0.08,
          },
          LEAD + 0.35
        );
      }

      // The line/curve shape fades in with the rest of the hero (opacity only).
      if (lineShape) {
        tl.to(lineShape, { autoAlpha: 1, duration: 0.8, ease: "power3.out" }, LEAD);
      }
    }

    // Sync the reveal with the preloader. main.js calls window.__heroReveal()
    // the instant the curtain finishes clearing, so the hero animates in with
    // no white gap. start() is idempotent, so the direct call, the event, and
    // the safety timeout can't double-fire.
    var started = false;
    function start() {
      if (started) return;
      started = true;
      play();
    }

    var preloader = document.querySelector(".preloader");
    if (preloader) {
      // Primary, reliable trigger — invoked directly from the preloader timeline.
      window.__heroReveal = start;
      // Fallbacks in case the preloader timeline is skipped/interrupted. The
      // real trigger fires when the curtain slides up (~6.2s: 4.5s count + 0.5s
      // heading fade + 0.6s curve + 0.6s flatten), so this safety timeout must
      // sit AFTER that — otherwise it would reveal the hero behind the curtain.
      window.addEventListener("preloader:lift", start, { once: true });
      window.setTimeout(start, 7500);
    } else {
      start();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
