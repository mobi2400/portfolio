# Portfolio

A dark, premium single-page developer portfolio built with **React + Vite** — inspired by the shan-portfolio and leeshark portfolio references (bold animated hero, project showcase, skills, contact).

## Quick start

```bash
npm install
npm run dev      # start dev server (http://localhost:5173)
npm run build    # production build → dist/
npm run preview  # preview the production build
```

## Make it yours

All copy lives in **`src/data.js`** — edit:

- `profile` — your name, role, initials, intro, email, resume link, stats
- `projects` — your featured work (title, description, tags, live/source links)
- `skills` — grouped tech chips
- `socials` — your links

Then update the `<title>` and meta description in `index.html`.

## Design

- **Theme:** dark premium — deep near-black background, violet→cyan gradient accents, ambient glow.
- **Fonts:** Space Grotesk (display) + Inter (body), loaded from Google Fonts.
- **Motion:** scroll-reveal via IntersectionObserver, hover lifts on cards/buttons. Respects `prefers-reduced-motion`.
- **Sections:** Hero · Projects · Skills · Contact.

## Deploy

Works on Vercel / Netlify / GitHub Pages. Build command `npm run build`, output dir `dist`.
