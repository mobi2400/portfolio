/**
 * Single source of truth for anything that has to name the site absolutely:
 * canonical links, Open Graph URLs, and the sitemap. Change SITE_URL here and
 * every generated tag in index.html follows. The static pages under
 * public/projects/ carry literal URLs, so they need a find/replace too.
 */
export const SITE_URL = 'https://mobi2400.xyz'

export const PERSON = {
  name: 'Mobasshir Shakil Khan',
  // Name searches are how a recruiter returns to a site they half remember, and
  // they rarely retype it exactly. These are the real forms the name appears in
  // across LinkedIn, GitHub and npm — not invented variants.
  alternateName: [
    'Md Mobasshir Shakil Khan',
    'Mobasshir Khan',
    'Mobasshir',
    'mobi2400',
  ],
  jobTitle: 'AI Engineer',
  // The same role as advertised by different companies. A search engine uses
  // these to match a query like "LLM engineer Bangalore" to this entity.
  jobTitles: [
    'AI Engineer',
    'LLM Engineer',
    'Generative AI Engineer',
    'AI Application Engineer',
    'Machine Learning Engineer (Applied)',
    'Software Engineer',
    'Backend Engineer',
  ],
  email: 'mobasshirkhan9931@gmail.com',
  city: 'Bengaluru',
  region: 'Karnataka',
  country: 'IN',
  sameAs: [
    'https://github.com/mobi2400',
    'https://www.linkedin.com/in/md-mobasshir-shakil-khan-8ba835326/',
    'https://x.com/mobi2400',
    'https://medium.com/@mobasshirkhan9931',
    'https://www.npmjs.com/~mobasshirkhan',
  ],
}

/**
 * The terms a recruiter or hiring manager actually types. Every one of these is
 * backed by something on the page or in a linked repo — knowsAbout is a claim
 * to search engines, so padding it with things he has not shipped would be the
 * same failure mode the site itself argues against.
 */
export const KNOWS_ABOUT = [
  // --- role synonyms: the same job under the names different companies use ---
  'AI Engineering',
  'LLM Engineering',
  'Generative AI Engineering',
  'Applied Machine Learning',
  'AI Application Development',
  'Backend Engineering',
  'Full-stack Engineering',
  'Software Engineering',
  // --- retrieval, under every name it is advertised by ---
  'Retrieval-Augmented Generation',
  'RAG pipelines',
  'Vector search',
  'Similarity search',
  'Neural search',
  'Nearest-neighbour search',
  'Document retrieval',
  'Knowledge base question answering',
  'Grounded generation',
  'Citation grounding',
  'Chunking strategies',
  'Context engineering',
  // --- agents, under every name it is advertised by ---
  'AI agents',
  'Agentic workflows',
  'Autonomous agents',
  'Tool calling',
  'Function calling',
  'Orchestration frameworks',
  'Workflow automation',
  // --- reliability vocabulary ---
  'Guardrails',
  'AI reliability engineering',
  'Trustworthy AI',
  'Responsible AI',
  'Red-teaming',
  'Adversarial testing',
  'Benchmarking',
  'Regression testing',
  // --- delivery vocabulary ---
  'LLMOps',
  'Containerisation',
  'Continuous integration',
  'Continuous deployment',
  'API design',
  'Streaming APIs',
  'Structured output',
  'JSON mode',
  // --- original list ---
  'Artificial Intelligence',
  'AI Engineering',
  'Large Language Models',
  'LLM application development',
  'Generative AI',
  'Agentic AI',
  'Multi-agent orchestration',
  'AI agents',
  'Retrieval-Augmented Generation (RAG)',
  'Vector databases',
  'Qdrant',
  'FAISS',
  'Semantic search',
  'Hybrid search (BM25 + dense retrieval)',
  'Rerankers',
  'Text embeddings',
  'Sentence Transformers',
  'LLM evaluation',
  'Eval harnesses',
  'AI safety and grounding',
  'Hallucination mitigation',
  'Prompt engineering',
  'Model routing',
  'Gemini API',
  'Groq',
  'OpenRouter',
  'Llama',
  'Qwen',
  'Python',
  'TypeScript',
  'JavaScript',
  'FastAPI',
  'Next.js',
  'React',
  'Node.js',
  'PostgreSQL',
  'Prisma',
  'Redis',
  'Server-Sent Events',
  'REST APIs',
  'Docker',
  'GitHub Actions',
  'CI/CD',
  'DevOps',
  'pytest',
  'Playwright',
  'Test automation',
  'Developer tools',
  'Open source software',
  'npm package development',
  'PyPI package development',
  'Machine Learning',
  'Natural Language Processing',
  'Software Engineering',
  'Backend development',
  'Full-stack development',
  'RegTech',
  'Compliance automation',
  'Regulated domains',
]

/**
 * The FAQ, in one place. The same questions and answers are rendered visibly in
 * src/template.html and emitted as FAQPage schema at build time — Google treats
 * FAQ markup that has no on-page counterpart as spam, so the build asserts that
 * every question below actually appears in the template and fails if they drift.
 *
 * These are the long-tail queries a recruiter or hiring manager types in full
 * ("can he do RAG", "AI engineer available remote Bangalore"), which is where a
 * personal site can realistically outrank a job board.
 */
export const FAQ = [
  {
    q: 'What kind of AI engineer are you?',
    a: 'I build applied AI systems — LLM applications, agentic workflows and retrieval-augmented generation (RAG) pipelines — rather than training foundation models from scratch. In practice that means the work sits between machine learning and backend engineering: shipping AI features that hold up in production, with evaluation and guardrails around them. Titles that map to what I do: AI engineer, LLM engineer, generative AI engineer, AI application engineer, machine learning engineer (applied).',
  },
  {
    q: 'What does "AI for regulated domains" actually mean?',
    a: 'Domains where being confidently wrong is expensive — banking compliance, legal and contract review, anything a regulator can audit. The engineering difference is that a plausible-sounding answer is a failure, not a partial success. So every system I ship has a deterministic floor beneath the model, gates on recall rather than precision where a miss is the costly error, and refuses to assert anything it cannot ground in a citation. This is the work sometimes labelled RegTech, compliance automation, or trustworthy and responsible AI.',
  },
  {
    q: 'Do you have production RAG and vector search experience?',
    a: 'Yes. I have built retrieval-augmented generation pipelines using Qdrant and FAISS for vector search, BGE and MiniLM sentence-transformer embeddings, hybrid retrieval combining BM25 with dense search and rank fusion, and cross-encoder rerankers on top. DebateIQ runs RAG across four separate stores with model routing and fallback chains. The retrieval code and its benchmarks are public on GitHub.',
  },
  {
    q: 'How do you evaluate LLM systems and prevent hallucination?',
    a: 'With eval harnesses that run like tests rather than demos. I benchmark citation validity and groundedness, not just latency; I gate on recall where a false negative is the expensive error; I baseline human inter-annotator agreement before trusting a model score at all; and I probe adversarially for the failure mode rather than the happy path. The benchmark suite on DEBASS scores citation validity directly.',
  },
  {
    q: 'What is your technical stack?',
    a: 'Python with FastAPI and Pydantic on the backend; TypeScript with Next.js, React and Node.js on the front; PostgreSQL with Prisma, and Redis for caching and sessions. Models via Gemini, Groq (Llama and Qwen) and OpenRouter. Qdrant and FAISS for vectors. Docker, GitHub Actions CI/CD and Vercel for shipping, with pytest and Playwright for tests.',
  },
  {
    q: 'Have you shipped anything people actually use?',
    a: 'Yes — DocsGuard is published on both npm and PyPI and runs at roughly 338 installs a month in other developers’ terminals. The site and tournament software for SMVIT DebSoc run live in production, where a live round cannot wait for a staging environment. Every project on this site links to its own repository so the claim is checkable rather than asserted.',
  },
  {
    q: 'Are you available for hire, and do you work remotely?',
    a: 'Yes — I am open to AI engineering roles, full-time or contract, remote or based in Bengaluru (Bangalore), Karnataka, India. The fastest way to reach me is email at mobasshirkhan9931@gmail.com, or through LinkedIn and GitHub.',
  },
]

/** Pages that belong in the sitemap, in priority order. */
export const ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/projects/docsguard.html', priority: '0.8', changefreq: 'monthly' },
  { path: '/projects/debateiq.html', priority: '0.8', changefreq: 'monthly' },
  { path: '/projects/dockgate.html', priority: '0.8', changefreq: 'monthly' },
  { path: '/projects/regulated-ai.html', priority: '0.8', changefreq: 'monthly' },
  { path: '/projects/axiom.html', priority: '0.7', changefreq: 'monthly' },
  { path: '/projects/lrnr.html', priority: '0.7', changefreq: 'monthly' },
  { path: '/projects/codelogs.html', priority: '0.7', changefreq: 'monthly' },
  { path: '/projects/debsoc.html', priority: '0.7', changefreq: 'monthly' },
]
