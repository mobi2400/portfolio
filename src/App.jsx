import { useEffect, useRef } from 'react'
import templateHtml from './template.html?raw'

// Vendor scripts, loaded in the exact order the original template used them.
const SCRIPTS = [
  '/assets/js/jquery-3.7.1.min.js',
  '/assets/js/phosphor-icon.js',
  '/assets/js/boostrap.bundle.min.js',
  '/assets/js/aos.js',
  '/assets/js/magnific-popup.min.js',
  '/assets/js/jquery.marquee.min.js',
  '/assets/js/purecounter.js',
  '/assets/js/swiper-bundle.min.js',
  '/assets/js/gsap/gsap.js',
  '/assets/js/gsap/gsap-scroll-to-plugin.js',
  '/assets/js/gsap/gsap-scroll-smoother.js',
  '/assets/js/gsap/gsap-scroll-trigger.js',
  '/assets/js/gsap/gsap-split-text.js',
  '/assets/js/gsap/chroma.min.js',
  '/assets/js/slider-active.js',
  '/assets/js/custom-gsap.js',
  '/assets/js/main.js',
  '/assets/js/tw-cursor.js',
  '/assets/js/hero-intro.js',
  '/assets/js/hero-field.js',
  '/assets/js/experience-motion.js',
  '/assets/js/flagship-motion.js',
  '/assets/js/works-step.js',
  '/assets/js/contact-clock.js',
]

// Load scripts sequentially so each plugin is defined before the next runs.
function loadSequentially(srcs) {
  return srcs.reduce(
    (chain, src) =>
      chain.then(
        () =>
          new Promise((resolve) => {
            const s = document.createElement('script')
            s.src = src
            s.async = false
            s.dataset.ported = 'true'
            s.onload = resolve
            s.onerror = resolve // don't block the chain on a missing optional plugin
            document.body.appendChild(s)
          })
      ),
    Promise.resolve()
  )
}

export default function App() {
  const ref = useRef(null)

  // Navbar scroll-sync: on scroll down collapse the header to just the social
  // icons (via the `.fixed-header` class + CSS), restore the full bar at the top.
  // Kept in its own effect (independent of the vendor-script boot below) so it
  // survives StrictMode's mount/unmount/remount and doesn't depend on GSAP.
  // GSAP ScrollSmoother can swallow native scroll events and translate
  // #smooth-content instead of moving the window, so we poll every frame and read
  // the position from every possible source.
  useEffect(() => {
    let cancelled = false
    let rafId = 0
    let last = null
    const THRESHOLD = 260

    const getY = () => {
      const sm =
        window.ScrollSmoother && typeof window.ScrollSmoother.get === 'function'
          ? window.ScrollSmoother.get()
          : null
      if (sm && typeof sm.scrollTop === 'function') {
        const v = sm.scrollTop()
        if (v) return v
      }
      const w =
        window.scrollY ||
        window.pageYOffset ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0
      if (w) return w
      const content = document.querySelector('#smooth-content')
      if (content && window.gsap) return -(window.gsap.getProperty(content, 'y') || 0)
      return 0
    }

    const loop = () => {
      if (cancelled) return
      const header = document.querySelector('.header')
      if (header) {
        const on = getY() > THRESHOLD
        if (on !== last) {
          last = on
          header.classList.toggle('fixed-header', on)
        }
      }
      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
    }
  }, [])

  // Smooth-scroll for in-page hash links (e.g. the hero "view projects" button).
  // ScrollSmoother translates #smooth-content, so a native anchor jump doesn't
  // animate — route the click through ScrollSmoother.scrollTo when available,
  // else fall back to scrollIntogView.
  useEffect(() => {
    const onClick = (e) => {
      const link = e.target.closest('a[href^="#"]')
      if (!link) return
      const id = link.getAttribute('href').slice(1)
      if (!id) return
      const target = document.getElementById(id)
      if (!target) return
      e.preventDefault()
      const sm =
        window.ScrollSmoother && typeof window.ScrollSmoother.get === 'function'
          ? window.ScrollSmoother.get()
          : null
      if (sm && typeof sm.scrollTo === 'function') {
        sm.scrollTo(target, true, 'top top')
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  // Contact-form validation. The page lives inside a GSAP-transformed container
  // with a custom cursor, which can suppress the browser's native validation
  // popups — so validate explicitly on submit and block sending if invalid.
  useEffect(() => {
    const onSubmit = (e) => {
      const form = e.target.closest('#contact-form')
      if (!form) return
      const name = form.querySelector('[name="First Name"]')
      const email = form.querySelector('[name="Email Address"]')
      const message = form.querySelector('[name="Message"]')
      const emailOk = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test((email?.value || '').trim())

      let bad = null
      if (!name?.value.trim()) bad = name
      else if (!email?.value.trim() || !emailOk) bad = email
      else if (!message?.value.trim()) bad = message

      if (bad) {
        e.preventDefault()
        // reportValidity() surfaces the message reliably even when the native
        // bubble is otherwise suppressed by the transformed container.
        if (bad === email && email.value.trim() && !emailOk) {
          email.setCustomValidity('Please enter a valid email address (e.g. name@example.com)')
        } else {
          bad.setCustomValidity('')
        }
        bad.reportValidity()
        bad.focus()
      }
    }
    // Clear the custom message as the user edits so it can be re-validated.
    const onInput = (e) => {
      if (e.target.name === 'Email Address') e.target.setCustomValidity('')
    }
    document.addEventListener('submit', onSubmit)
    document.addEventListener('input', onInput)
    return () => {
      document.removeEventListener('submit', onSubmit)
      document.removeEventListener('input', onInput)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    // Give React a tick to paint the markup, then boot the vendor scripts.
    const id = requestAnimationFrame(() => {
      if (cancelled) return
      loadSequentially(SCRIPTS).then(() => {
        if (cancelled) return
        // The template's init code listens for DOMContentLoaded / window load,
        // which already fired before these scripts injected. Re-dispatch them so
        // the newly-registered handlers (preloader, GSAP, sliders) run.
        document.dispatchEvent(new Event('DOMContentLoaded'))
        window.dispatchEvent(new Event('load'))
      })
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(id)
      document.querySelectorAll('script[data-ported="true"]').forEach((s) => s.remove())
    }
  }, [])

  return <div ref={ref} dangerouslySetInnerHTML={{ __html: templateHtml }} />
}
