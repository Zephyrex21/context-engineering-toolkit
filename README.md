<p align="center">
  <img src="docs/banner.svg" alt="Context Toolkit" width="100%" />
</p>

<h1 align="center">Context Toolkit</h1>
<p align="center">
  <b>Send your model exactly what it needs. Nothing else.</b><br/>
  A full context-engineering pipeline — selection, compression, summarization, and evaluation —
  built on a genuinely $0 infrastructure stack.
</p>

<p align="center">
  <img src="https://github.com/Zephyrex21/context-engineering-toolkit/actions/workflows/tests.yml/badge.svg" alt="Tests" />
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT" />
</p>

<p align="center">
  <a href="#getting-started">Getting Started</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#testing">Testing</a> ·
  <a href="docs/BUILD_LOG.md">Full Development Log</a> ·
  <a href="docs/WRITEUP.md">Resume/Portfolio Writeup</a>
</p>

---

## Screenshots

![Pipeline](docs/screenshots/pipeline.png)
*The Pipeline tab mid-run — select → compress → summarize → evaluate, live token count, real reduction %.*

![Home](docs/screenshots/home.png)
*Homepage — value prop and direct links into every tool.*

![Dashboard](docs/screenshots/dashboard.png)
*Dashboard — real aggregate stats pulled from actual pipeline runs, not placeholder numbers.*

**Live frontend:** [Vercel](https://context-engineering-toolkit-xi.vercel.app/) · **Backend:** [Render](https://context-toolkit-server.onrender.com/api/health)

The existing deployments are undergoing Phase 0 verification; frontend availability does not imply the backend is healthy.

---

## Revival roadmap — toward v2

> **Development status (29 December 2026): Phase 0 started.** We are reviving the existing toolkit into **Context Intelligence Studio** (working brand), an AI developer workspace for context optimization, evidence preservation and reproducible evaluation. The 9.5/10 quality goal is aspirational, not a measured rating or a claim of completion.

### Phase tracker

| Phase | Scope | Status |
|---|---|---|
| 0 | Recovery, CI and deployment baseline | In progress |
| 1 | Rebranding and premium responsive UI/workspace | Planned |
| 2 | Context engine and strict token budgets | Planned |
| 3 | Live execution, optimization policies and observability | Planned |
| 4 | Reproducible evaluation and benchmarks | Planned |
| 5 | Developer API, SDK, CLI and MCP integration | Planned |
| 6 | Security, privacy, performance and production hardening | Planned |
| 7 | Documentation, release and portfolio polish | Planned |

### Phase 0 — Recovery and stability
- [x] Audit the existing Vercel and Render deployment configuration; retain the existing projects and free-tier plans.
- [ ] Diagnose API connectivity, cold starts, CORS, and provider health; use honest status messages.
- [x] Restore CI, verify dependency/runtime compatibility, run existing unit tests and production build.
- [ ] Verify live health, token counting, and a complete pipeline smoke test; explicitly distinguish optional LLM stages.
- [x] Record baseline results and unresolved limitations.

**Phase 0 baseline (29 December 2026):**
- [CI run](https://github.com/Zephyrex21/context-engineering-toolkit/actions/runs/52557188326) passed: 45 frontend + 48 backend tests, frontend production build. Repaired both npm lockfiles without changing direct dependencies and aligned CI with Node 24.
- Existing Vercel production deployment reached READY; Render deployed the CI repair commit and reported live. Health API returned OK, MongoDB connected, transformer embeddings loaded, and CORS allowed the existing frontend origin.
- Synthetic smoke test: token endpoint returned 7 tokens; an optimization pipeline reduced 25 to 20 tokens while retaining the requested fact. This is a single smoke test, not a benchmark.
- **Open:** LLM evaluation was skipped because Gemini returned a free-tier access error (403), and the existing Groq account returned model-not-found (404) for `llama-3.1-8b-instant`. Validate an accessible free model before changing provider defaults; no billing changes.
- **Open:** Render logs identified an Express proxy/rate-limiter warning; verify trusted proxy configuration before changing it. Improve cold-start recovery and re-test the full browser workflow before closing Phase 0.

### Phase 1 — Rebranding and UI/UX
- [ ] Finalize the product identity, logo, favicon, banner and design system.
- [ ] Separate the public landing page from the developer workspace.
- [ ] Build an animated context-flow hero, smooth accessible theme transitions, responsive navigation and polished tool/result layouts.
- [ ] Improve loading, error, empty states and keyboard navigation; add URL-based routing.
- [ ] Update screenshots and ensure consistency across light and dark themes.

### Phase 2 — Context engine
- [ ] Introduce structure-aware chunking, hybrid lexical/semantic retrieval and relevance-aware compression.
- [ ] Enforce final token budgets; explicitly handle oversize or pinned content.
- [ ] Preserve facts, numbers, entities, system instructions and source provenance.
- [ ] Support text, Markdown, source code, JSON and multiple sources; report truncation and exclusions.
- [ ] Add regression coverage for each algorithm and boundary case.

### Phase 3 — Real-time execution and optimization
- [ ] Replace timer-based progress with actual backend execution events (SSE).
- [ ] Add cancellation, partial results, stage timing, token accounting, and fast/balanced/high-fidelity policies.
- [ ] Introduce provider adapters with controlled fallback and bounded retries, caching and concurrency.
- [ ] Explain optimization decisions, retained/removed context and measured costs.

### Phase 4 — Evaluation and evidence
- [ ] Build at least 150 reproducible benchmark cases covering QA, long context, conversation, code, factual/numerical preservation, multi-source reasoning and adversarial inputs.
- [ ] Compare raw context and optimization strategies on the same model and settings; separate semantic similarity proxies from source-grounded fact checks.
- [ ] Record actual provider usage where supported, end-to-end latency and optimization overhead.
- [ ] Publish datasets, scripts, methodology, baseline/results and failure analysis.

| Proposed acceptance goal | Target |
|---|---:|
| Final budget compliance (supported inputs) | 100% |
| End-to-end answer correctness | >= 90% |
| Critical fact retention | >= 95% |
| Median token reduction on compressible workloads | >= 40% |
| Accuracy degradation vs raw baseline | <= 3 percentage points |
| Core service test coverage | >= 85% |

These are targets; none should be advertised as achieved until measured on a documented benchmark.

### Phase 5 — Developer ecosystem
- [ ] Versioned REST API and OpenAPI reference.
- [ ] JavaScript/TypeScript SDK and CLI.
- [ ] MCP server for token counting, context selection, compression, optimization and evaluation, with bounded input sizes and tests.
- [ ] Document integration examples for agentic AI and RAG applications.

### Phase 6 — Security and production readiness
- [ ] Add request schemas, quota controls, concurrency limits, redacted logging, prompt-injection resilience and graceful shutdown.
- [ ] Make run history private by default; define retention/deletion policy and keep BYOK credentials ephemeral.
- [ ] Add dependency/security checks, performance profiling, lazy-loading, and deployment regression checks.
- [ ] Measure Lighthouse accessibility/performance and real API latency rather than claiming unverified scores.

### Phase 7 — Release
- [ ] Update README, screenshots, architecture diagrams and developer guides.
- [ ] Publish benchmark evidence, changelog, stable version and reproducible demo.
- [ ] Verify both production deployments, CI, and regression tests against the release commit.
- [ ] Reassess the project against its documented quality goals; publish only verified claims.

### Working principles

Preserve existing useful functionality; prefer focused phase commits and verifiable acceptance criteria over cosmetic score inflation. Keep the original hosting links and free-tier-first architecture; do not introduce paid services without approval. Update the tracker after each phase with test and deployment evidence.

---

## The problem

Most of what people paste into an LLM's context window is noise — irrelevant chunks, redundant
sentences, entire documents included "just in case." That costs tokens, adds latency, costs money,
and often makes the answer *worse* by burying the signal the model actually needs.

This toolkit is the fix, built end to end rather than as isolated demos: select the relevant
chunks with embeddings and MMR, compress what's left extractively, upgrade to a real LLM summary
**only** when extraction demonstrably falls short, and then prove the whole thing worked with a
real raw-vs-engineered answer comparison — not an assumed claim.

## Key features

- **7 tools** — a flagship Pipeline that composes everything, a Dashboard with real usage
  analytics, and 5 standalone utilities (Token Counter, Context Selector, Compressor, Summarizer,
  Evaluator)
- **Cost-conscious by design** — the Pipeline only spends an LLM call when free extractive methods
  measurably aren't enough, and reports why either way
- **Bring-your-own-key** — visitors can use their own Gemini/Groq key, bypassing the app's shared
  rate limit entirely, kept in memory only, never persisted
- **Light/dark theme**, Apple-inspired design system, fully responsive (sidebar collapses to a
  mobile top bar)
- **93 documented automated tests** (45 frontend DOM-interaction tests, 48 backend unit tests) — real
  simulated clicks and state assertions on the frontend, real regression coverage on the backend
  (including a test that reproduces a historical bug on demand to prove the fix holds) — CI is configured to run
  both suites on pushes to main and pull requests targeting main; the latest verified baseline passed all 93 tests
- **Genuinely free to run** — local embeddings, extractive compression, and 5 of 7 tools need zero
  API keys; the rest run on free tiers with no credit card required anywhere in the stack

## Architecture

```mermaid
flowchart LR
    subgraph Client["React + Vite + Tailwind — Vercel"]
        UI["7 tools: Pipeline, Dashboard,\nToken Engine, Selector,\nCompressor, Summarizer, Evaluator"]
    end

    subgraph Server["Express — Render free tier"]
        direction TB
        Select["Scissors\nSelect"] --> Compress["Funnel\nCompress"]
        Compress --> Summarize["Gear\nSummarize\n(only if needed)"]
        Summarize --> Evaluate["Gauge\nEvaluate"]
    end

    UI -->|REST, rate-limited| Server

    Compress -.->|local, free, always| Embed[("transformers.js\n(TF-IDF fallback)")]
    Select -.->|local, free, always| Embed
    Summarize -.->|paid quota, skipped\nif extraction is enough| LLM[("Gemini / Groq\nfree tier, or your own key")]
    Evaluate -.->|paid quota| LLM
    Server -.->|optional| Mongo[("MongoDB Atlas\nM0 free tier")]
```

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Recharts |
| Backend | Node.js, Express |
| Embeddings | transformers.js (local, free) with automatic TF-IDF fallback |
| Tokenization | `js-tiktoken` |
| LLM | Gemini 2.5 Flash-Lite / Groq Llama 3.1 (free tiers, or bring-your-own-key) |
| Persistence | MongoDB Atlas (free M0 tier, optional) |
| Testing | Vitest, React Testing Library, jsdom |
| Hosting | Vercel (frontend) + Render (backend), both free tier |

## Why $0 infrastructure

Every piece here is genuinely free, not a crippled trial. Local embeddings mean selection costs
nothing no matter how many times you run it. Extractive compression is pure computation — zero API
calls. The LLM only gets involved when the free path demonstrably isn't enough. Free tiers on
Gemini/Groq, MongoDB Atlas, and Render/Vercel cover a real working demo without ever reaching for a
credit card — the rate limiter and bring-your-own-key support exist specifically so that stays true
even under public traffic.

---

## Getting started

**Prerequisites:** Node.js 18+

```bash
# 1. Backend
cd server
cp .env.example .env
npm install
npm run dev          # http://localhost:3001

# 2. Frontend (separate terminal)
cd client
cp .env.example .env
npm install
npm run dev           # http://localhost:5173
```

Open `http://localhost:5173`. Five of the seven tools work immediately with zero configuration.
For the two that need an LLM (Summarizer, Evaluator) and the full Pipeline, either add a free key
to `server/.env`:

```bash
GEMINI_API_KEY=your-key-here   # free at aistudio.google.com, no card required
```

...or click **Settings** in the sidebar and paste your own key in directly — no restart needed.

## Testing

```bash
cd client && npm test    # 45 tests across 14 files — real DOM interaction tests
cd server && npm test    # 48 tests across 7 files — chunking, compression, selection,
                          # dashboard stats, pricing, similarity, tokenization
```

93 tests total. CI (`.github/workflows/tests.yml`) runs both suites plus a production build
check on every push and pull request.

## Deploying (still $0)

- **Frontend →** Vercel (root directory `client`, framework preset Vite)
- **Backend →** Render free web service (root directory `server`, build `npm install`, start `npm start`)
- Set `CLIENT_ORIGIN` on Render to your Vercel URL, and `VITE_API_URL` on Vercel to your Render URL
- Render's free tier sleeps after 15 minutes idle — the app detects this and shows a "waking up"
  message on first load rather than looking broken

---

## Project structure

```
server/
  src/
    routes/       API endpoints — health, tokens, context, compress, summarize, evaluate, pipeline, dashboard
    services/      Core logic — chunking, embeddings, compression, summarization, LLM client, pipeline orchestration
    db/             MongoDB models (optional, graceful no-op if unconfigured)
    middleware/       Rate limiting
    test/              48 backend unit tests

client/
  src/
    components/    All 7 tool UIs + shared UI (Sidebar, Home, Logo, ThemeToggle, SettingsPanel)
    context/        Theme + API key state
    api/             Fetch wrappers, one per backend route group
    test/             45 automated interaction tests
```

Full file-by-file breakdown, including every service and component: see the
[development log](docs/BUILD_LOG.md).

## The full story

This README is deliberately the short version. The [development log](docs/BUILD_LOG.md) has the
complete build history — every one of the 8 phases, 3 real bugs found and fixed with the exact
testing that caught them, the design system decisions, and an honest account of one debugging dead
end (a hypothesis that didn't pan out, documented rather than hidden). Worth reading if you want to
see the actual engineering process, not just the finished result.

## License

MIT
