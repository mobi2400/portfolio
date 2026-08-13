import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE_URL, ROUTES, PERSON, KNOWS_ABOUT, FAQ } from './seo.config.js'

// The project is "type": "module", so __dirname is not defined here.
const rootDir = dirname(fileURLToPath(import.meta.url))

/**
 * App.jsx injects template.html at runtime, so the shipped index.html was an
 * empty <div id="root"> — nothing for a crawler, a LinkedIn/Slack link preview,
 * or a JS-less reader to index. This inlines the same markup at build time, so
 * the page is fully readable before a single script runs. React then renders
 * identical content into the container on mount.
 */
function prerenderTemplate() {
  return {
    name: 'prerender-template',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const tpl = readFileSync(resolve(rootDir, 'src/template.html'), 'utf8')
        // FAQPage schema whose questions are not visible on the page is a
        // Google spam violation, so treat divergence as a build error rather
        // than something to discover in Search Console months later.
        // Only `&` is entity-escaped in the rendered questions; quotes are
        // literal in text content, so escaping them here would never match.
        const missing = FAQ.map((f) => f.q).filter(
          (q) => !tpl.includes(q.replace(/&/g, '&amp;'))
        )
        if (missing.length) {
          throw new Error(
            'FAQ schema/markup drift — these questions are in seo.config.js ' +
              'but not visible in src/template.html:\n  ' +
              missing.join('\n  ')
          )
        }
        return html.replace(
          '<div id="root"></div>',
          `<div id="root">${tpl}</div>`
        )
      },
    },
  }
}

/**
 * The projects a recruiter is most likely to land on from search. Kept next to
 * the schema that uses them rather than in seo.config.js, because nothing else
 * consumes them.
 */
const PROJECTS = [
  {
    name: 'DocsGuard',
    url: '/projects/docsguard.html',
    description:
      'A pre-commit hook that reads your own architecture docs and blocks commits that contradict them — and will not accuse you of anything it cannot quote. Published on npm and PyPI.',
    keywords:
      'developer tools, pre-commit hook, local embeddings, semantic search, npm package, PyPI package, Python',
  },
  {
    name: 'DebateIQ',
    url: '/projects/debateiq.html',
    description:
      'A multi-agent AI debate coach: multi-model routing by task, RAG across four stores, and fallback chains for rate limits.',
    keywords:
      'multi-agent orchestration, RAG, retrieval augmented generation, LLM routing, Gemini, Groq, OpenRouter, AI agents',
  },
  {
    name: 'dockgate',
    url: '/projects/dockgate.html',
    description:
      'A shipping gate for containerised services — checks that run before a release is allowed out.',
    keywords: 'Docker, CI/CD, GitHub Actions, DevOps, release engineering',
  },
  {
    name: 'Regulated AI',
    url: '/projects/regulated-ai.html',
    description:
      'Contracts scanned against regulator circulars and routed green or red, gated on recall rather than precision, with human inter-annotator baselines before the model is trusted.',
    keywords:
      'RegTech, compliance automation, document AI, LLM evaluation, recall-gated metrics, regulated domains',
  },
  {
    name: 'Axiom',
    url: '/projects/axiom.html',
    description:
      'Tournament tooling running in production for a university debating society.',
    keywords: 'Next.js, PostgreSQL, Prisma, production systems',
  },
  {
    name: 'LRNR',
    url: '/projects/lrnr.html',
    description: 'A learning tool built around spaced retrieval and quizzing.',
    keywords: 'education technology, LLM application, FastAPI',
  },
  {
    name: 'CodeLogs',
    url: '/projects/codelogs.html',
    description: 'Developer tooling for keeping a durable record of engineering decisions.',
    keywords: 'developer tools, engineering documentation, CLI',
  },
]

/**
 * A single JSON-LD graph in the head. This is the machine-readable half of the
 * page: it is how a search engine learns the role, the location, and the stack
 * without having to infer any of it from prose. knowsAbout carries the terms a
 * recruiter searches; every entry is backed by something on the page.
 */
function injectJsonLd() {
  return {
    name: 'inject-json-ld',
    transformIndexHtml() {
      const graph = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Person',
            '@id': `${SITE_URL}/#person`,
            name: PERSON.name,
            alternateName: PERSON.alternateName,
            url: SITE_URL,
            image: `${SITE_URL}/assets/images/shapes/mobasshir-hero.jpg`,
            jobTitle: PERSON.jobTitles,
            description:
              'AI engineer building agentic systems, retrieval and evaluation for regulated domains. Every system ships with a deterministic floor and refuses to assert what it cannot ground.',
            email: `mailto:${PERSON.email}`,
            address: {
              '@type': 'PostalAddress',
              addressLocality: PERSON.city,
              addressRegion: PERSON.region,
              addressCountry: PERSON.country,
            },
            homeLocation: {
              '@type': 'Place',
              name: `${PERSON.city}, ${PERSON.region}, India`,
            },
            // The list is grouped by theme for readability, which lets a term
            // appear twice; a duplicate in knowsAbout reads as padding.
            knowsAbout: [...new Set(KNOWS_ABOUT)],
            knowsLanguage: ['English'],
            sameAs: PERSON.sameAs,
            seeks: {
              '@type': 'Demand',
              name: 'AI engineering roles — full-time or contract, remote or Bengaluru',
            },
            worksFor: {
              '@type': 'Organization',
              name: 'SMVIT DebSoc',
              url: 'https://smvitdebsoc.com',
            },
            hasOccupation: PERSON.jobTitles.map((name) => ({
              '@type': 'Occupation',
              name,
              occupationalCategory: '15-1252.00',
              skills: [...new Set(KNOWS_ABOUT)].join(', '),
              occupationLocation: {
                '@type': 'City',
                name: `${PERSON.city}, India`,
              },
            })),
          },
          {
            '@type': 'WebSite',
            '@id': `${SITE_URL}/#website`,
            url: SITE_URL,
            name: `${PERSON.name} — ${PERSON.jobTitle}`,
            inLanguage: 'en',
            publisher: { '@id': `${SITE_URL}/#person` },
          },
          {
            '@type': 'ProfilePage',
            '@id': `${SITE_URL}/#webpage`,
            url: `${SITE_URL}/`,
            name: `${PERSON.name} — AI Engineer | RAG, LLM Agents | ${PERSON.city}`,
            isPartOf: { '@id': `${SITE_URL}/#website` },
            about: { '@id': `${SITE_URL}/#person` },
            mainEntity: { '@id': `${SITE_URL}/#person` },
            inLanguage: 'en',
          },
          {
            '@type': 'FAQPage',
            '@id': `${SITE_URL}/#faq`,
            isPartOf: { '@id': `${SITE_URL}/#website` },
            mainEntity: FAQ.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
          {
            '@type': 'ItemList',
            '@id': `${SITE_URL}/#projects`,
            name: 'Selected engineering work',
            itemListElement: PROJECTS.map((p, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              item: {
                '@type': 'SoftwareSourceCode',
                name: p.name,
                url: `${SITE_URL}${p.url}`,
                description: p.description,
                keywords: p.keywords,
                author: { '@id': `${SITE_URL}/#person` },
              },
            })),
          },
        ],
      }
      return {
        tags: [
          {
            tag: 'script',
            attrs: { type: 'application/ld+json' },
            children: JSON.stringify(graph),
            injectTo: 'head',
          },
        ],
      }
    },
  }
}

/** Emits sitemap.xml with today's date so lastmod is never stale on deploy. */
function emitSitemap() {
  return {
    name: 'emit-sitemap',
    apply: 'build',
    closeBundle() {
      const today = new Date().toISOString().slice(0, 10)
      const urls = ROUTES.map(
        (r) =>
          `  <url>\n    <loc>${SITE_URL}${r.path}</loc>\n` +
          `    <lastmod>${today}</lastmod>\n` +
          `    <changefreq>${r.changefreq}</changefreq>\n` +
          `    <priority>${r.priority}</priority>\n  </url>`
      ).join('\n')
      const xml =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      writeFileSync(resolve(rootDir, 'dist/sitemap.xml'), xml)
    },
  }
}

export default defineConfig({
  plugins: [react(), prerenderTemplate(), injectJsonLd(), emitSitemap()],
})
