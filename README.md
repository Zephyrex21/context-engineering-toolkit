# Context Intelligence Studio

> Make every token count. Optimize, inspect and evaluate LLM context before it reaches your model.

[![Tests](https://github.com/Zephyrex21/context-engineering-toolkit/actions/workflows/tests.yml/badge.svg)](https://github.com/Zephyrex21/context-engineering-toolkit/actions/workflows/tests.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**[Open Studio](https://context-engineering-toolkit-xi.vercel.app/#studio)** · [API health](https://context-toolkit-server.onrender.com/api/health) · [API reference](docs/openapi.yaml) · [Release notes](docs/REVIVAL.md)

A free-tier-first context engineering workbench for developers building LLM applications. Unlike a chat interface, Studio transforms source material into a bounded, inspectable evidence packet with original-source provenance. The core optimizer requires no LLM key.

## What you can do

- Import up to 12 text sources and pin mandatory instructions or evidence.
- Rank chunks using query-local BM25, stemmed lexical matching, TF-IDF and rank fusion, optionally augmented by local embeddings.
- Pack extractive context against an explicit tokenizer budget; inspect retained source offsets, duplicates and omitted chunks.
- Check specified evidence strings and stream actual execution stages with cancellation.
- Export optimized context and JSON results; optionally compare raw and optimized contexts with a bring-your-own-key LLM.
- Use the original seven tools (pipeline, dashboard, tokens, selector, compressor, summarizer, evaluator), or integrate the new API, JavaScript SDK, CLI and local MCP server.

## Measured benchmark

| Metric | Result |
| --- | ---: |
| Synthetic cases across seven categories | 168 |
| Budget compliance | 100% |
| Exact-substring evidence retained | 100% |
| Prefix-truncation baseline retention | 42.86% |
| Median token reduction | 73.5% |
| Local median optimizer latency | 7 ms |

These reproducible, templated cases use **fast lexical mode**, not an LLM. They test evidence-string retention, not real-world answer accuracy, security against prompt injection or production speed. See [cases](server/benchmarks/cases.js), [raw results](server/benchmarks/results.json) and run `npm run benchmark` in `server/`.

## Real-data evaluation (Phase 8)

A reproducible SQuAD 2.0 development-set study compares prefix, BM25 and Studio against annotated answer spans on 100 questions at two budgets. Studio retains 82.5% / 90.0% of gold spans at 96 / 192 tokens, with 100% budget compliance. BM25 scores 85% / 90%; Studio does not outperform this baseline. [Methodology and results](docs/EVALUATION.md) · [Live benchmark dashboard](https://context-engineering-toolkit-xi.vercel.app/#benchmarks).

## Performance and security (Phase 9)

Route-level code splitting, bounded segmentation, request validation, local concurrency limits, security headers and dependency remediation. [Measured audit, reproducible checks and remaining risks](docs/PERFORMANCE_SECURITY.md) · [Quality workflow](https://github.com/Zephyrex21/context-engineering-toolkit/actions/workflows/quality.yml).

## Advanced evaluation (2.1 release candidate)

1,000 SQuAD 2.0 question IDs disjoint from the earlier study, five methods and two budgets (10,000 runs). All runs complied with the token budget.

| Method | Gold-span recall @96 | Gold-span recall @192 |
| --- | ---: | ---: |
| BM25 | 88.25% | 92.75% |
| Classic Studio | 86.13% | 91.13% |
| Rank fusion | **89.13%** | **93.63%** |

The gain is +0.875 percentage points at both budgets; the 96-token paired confidence interval includes zero. This measures retrieval evidence, not answer correctness. [Full protocol, raw results and limitations](docs/PHASES_10_17.md).

## Independent public-data validation

The cross-dataset validation suite evaluates 200 HotpotQA multi-hop questions and all 300 labeled SciFact test claims at two fixed token budgets. It compares prefix truncation, BM25 and Studio rank fusion, verifies source provenance, and separates document recall from sentence-level evidence recall. Six automated end-to-end integration journeys also exercise JavaScript, Python, both CLIs, MCP and SSE. All 3,000 real-data runs complied with token and provenance checks; all six journeys passed. Fusion recall at 384 tokens was 70.12% (HotpotQA) and 74.07% (SciFact), versus 70.09% and 74.71% for BM25. All four paired confidence intervals include zero, so no consistent superiority is claimed.

[Validation protocol and measured results](docs/REAL_WORLD_VALIDATION.md) · [Submit a voluntary developer trial](https://github.com/Zephyrex21/context-engineering-toolkit/issues/new?template=validation.yml). Independent human trials remain open.

## Advanced retrieval engines (2.2)

Adaptive routing, bounded two-hop cross-source graph association, and optional local BGE embeddings/cross-encoder reranking are now available as explicit strategies. The stable fusion default is preserved. The 80-case lexical regression produced 320 new runs with 100% budget and provenance compliance; graph retrieval improved HotpotQA at 384 tokens but regressed on SciFact, so it remains opt-in. Real neural model inference needs an authorized runtime smoke after the environment blocked unexpected telemetry. [Architecture, results and configuration](docs/PHASES_18_20.md).

## Intelligent optimization and verification (2.3)

Optional clause-level extraction, an operator-only LLMLingua-2 guidance adapter (real model runtime unverified), bounded conflict signals and a trained linear graph-versus-fusion strategy router. Evaluated on 40 question/claim IDs disjoint from router training at two budgets and five methods (400 runs). All budget and provenance checks passed; learned ranking is experimental and gains are mixed. Stable fusion remains the default. [Release protocol, benchmarks and limitations](docs/PHASES_21_25.md).

## Architecture

```mermaid
flowchart LR
  UI[React Studio] --> API[Express v2 API / SSE]
  SDK[SDK / HTTP clients] --> API
  CLI[CLI / MCP] --> Engine
  API --> Engine[Context engine]
  Engine --> Segment[Structure-aware segments]
  Segment --> Rank[Lexical / hybrid ranking]
  Rank --> Pack[Budgeted extractive packing]
  Pack --> Verify[Evidence and provenance]
  Verify --> Optional[Optional LLM comparison]
  API --> UI
```

The legacy pipeline retains its separate summarization and evaluation stages. Optional MongoDB records aggregate legacy usage, rather than storing new query text. New Studio runs are not persisted by the server.

## Getting started

Node.js 24 and npm are recommended. No provider key or database is required for the core.

```bash
git clone https://github.com/Zephyrex21/context-engineering-toolkit.git
cd context-engineering-toolkit/server
npm ci
npm run dev
# In a separate terminal, from the repository root:
cd client
npm ci
npm run dev
```

Open http://localhost:5173. The server listens on port 3001 by default. Set `VITE_API_URL` if the frontend uses a different API origin (see client API configuration).

Optional server environment variables:

| Variable | Purpose |
| --- | --- |
| PORT, CLIENT_ORIGIN | HTTP port and allowed frontend origin |
| EMBEDDING_MODE=tfidf | Deterministic offline lexical ranking |
| GROQ_API_KEY, GEMINI_API_KEY | Optional legacy/shared LLM providers |
| GROQ_MODEL, GEMINI_MODEL | Provider model overrides; check your account's entitlement |
| ENABLE_SHARED_LLM=true | Explicitly enable shared-provider v2 evaluation (off by default) |
| MONGO_URI | Optional legacy aggregate metrics |

Use Settings on the homepage or workspace to configure Gemini or Groq. Explicitly save a key with Remember enabled for persistence only in this browser; uncheck for page-only use. The browser Summarizer and Evaluator require a personal key and the Pipeline remains keyless without one. Local storage is not encrypted and scripts on this origin can read it; clear keys on shared devices. Provider quota and model access are not guaranteed. No billing upgrade is required for keyless optimization. BYOK sends the supplied key and context to the backend and selected provider; do not use sensitive sources without appropriate authorization.

## API and integrations

```bash
curl http://localhost:3001/api/v2/optimize -H 'Content-Type: application/json' -d '{
  "sources":[{"id":"docs","text":"The renewal date is June 15. Other unrelated notes."}],
  "query":"What is the renewal date?",
  "budget":32,"mode":"fast","facts":["June 15"]
}'
```

The response includes context, budget metrics, provenance, evidence checks and timings. `POST /api/v2/stream` accepts the same body and emits `stage`, `result` or `error` SSE events. `GET /api/v2/status` reports capacity and shared-evaluation configuration. See [OpenAPI](docs/openapi.yaml).

JavaScript SDK (from the repository, not yet published to npm):

```js
import { ContextStudioClient } from './server/sdk/index.js';
const studio = new ContextStudioClient({ baseUrl: 'http://localhost:3001' });
const result = await studio.optimize({
  sources: [{ id: 'doc', text: 'The renewal date is June 15.' }],
  query: 'Renewal date?', budget: 32, mode: 'fast'
});
console.log(result.context);
```

CLI: `cd server && npm run cli -- optimize input.json` or `npm run cli -- tokens input.txt`. The local CLI optimizer runs offline in fast mode. Install the remote CLI/JS SDK using `npm install ./server/sdk` from repository root; Python SDK: `pip install ./packages/python`. Registry publication is pending. See [changelog](CHANGELOG.md).

Local MCP configuration (replace the absolute path):

```json
{
  "mcpServers": {
    "context-studio": {
      "command": "node",
      "args": ["/absolute/path/context-engineering-toolkit/server/bin/mcp.js"]
    }
  }
}
```

The stdio MCP server exposes `count_tokens`, `optimize_context`, `select_context`, `compress_context`, and `evaluate_context`. These are local extractive/evidence tools, not remote LLM judges.

## Testing

```bash
cd server && npm ci && npm test && npm run benchmark
cd ../client && npm ci && npm test && npm run build
```

The GitHub Actions workflows run server tests, controlled and real-data benchmark regressions, frontend tests/build, dependency audits, local concurrency checks and mobile Lighthouse reports. Release acceptance additionally requires a live smoke test, provider entitlement check, accessibility review and external load/security testing.

## Revival roadmap

| Phase | Scope | Implementation |
| --- | --- | --- |
| 0 | Recovery and stabilization | Implemented; deployment and provider verification tracked separately |
| 1 | Rebranding and UI redesign | Implemented |
| 2 | Core context engine | Implemented: extractive multi-source ranking, packing and provenance |
| 3 | Real-time execution | Implemented: SSE stages, heartbeat and cancellation |
| 4 | Evaluation and benchmarking | Implemented: controlled benchmark; independent real-world QA pending |
| 5 | SDK, CLI and MCP | Implemented: local/source distribution |
| 6 | Production hardening | Implemented: input/budget bounds, rate limits, privacy and graceful shutdown; full audit pending |
| 7 | Release and documentation | Implemented: README, API contract, release notes and verification checklist |
| 8 | Evaluation and scientific credibility | Implemented: SQuAD 2.0, BM25 and prefix baselines, limited provider pilot; larger answer-quality study pending |
| 9 | Performance and security | Implemented: security fixes, dependency audit, concurrency and Lighthouse checks; external audit and performance targets remain |
| 10 | Advanced context retrieval | Implemented; single-dataset gain, broader validation pending |
| 11 | Scientific evaluation | 10,000 retrieval runs; multi-model answer-quality evaluation pending |
| 12 | Intelligent context optimization | Implemented: auto mode, fidelity deduplication, diagnostics |
| 13 | Workspace UX and performance | Implemented; independent performance target verification pending |
| 14 | Developer ecosystem | Installable JS/Python SDK, CLI, MCP, Docker; registry publication pending |
| 15 | Production reliability | Request telemetry, validation and bounded load check; external audit pending |
| 16 | Real-world validation | Cross-dataset public evaluation and 6 end-to-end integration journeys; independent users pending |
| 17 | Stable release | 2.1 release candidate; external acceptance gates pending |
| 18 | Adaptive context engine | Implemented: deterministic route selection; experimental |
| 19 | Semantic ranking | Optional BGE adapter implemented; real-model smoke blocked/pending |
| 20 | Graph retrieval | Bounded graph implemented and regression-tested; mixed benchmark results |
| 21 | LLMLingua-2 compression | Optional local adapter and exact-clause fallback implemented; real-model runtime validation pending |
| 22 | Context verification and contradictions | Exact provenance/pin checks and bounded lexical conflict signals implemented |
| 23 | Learned strategy routing | Trained linear model implemented; experimental, fusion remains default |
| 24 | Comparative benchmarking and performance | 400 disjoint-router-test runs, 100% budget/provenance compliance; production speed and neural accuracy pending |
| 25 | Production release | 2.3.0 experimental engine update; stable neural/research acceptance gates remain open |

See [remaining release gates](docs/REVIVAL.md) and [2.1 evidence](docs/PHASES_10_17.md). Earlier development history: [build log](docs/BUILD_LOG.md), [original writeup](docs/WRITEUP.md). Historical screenshots in `docs/screenshots` depict the previous interface.

MIT · Built by [Saurabh Raj Shekhar (Zephyrex21)](https://github.com/Zephyrex21).
