# Context Intelligence Studio 2.0 — revival release

## Changes
- Rebranded landing page, responsive workspace and Studio optimizer.
- Versioned API, provenance, explicit budget invariant, pinned sources, fact-retention checks and actual SSE execution events.
- Controlled 168-case benchmark with a prefix baseline and machine-readable results.
- Source-distributed JavaScript SDK, offline CLI and stdio MCP tools.
- Input limits, bounded concurrency, sanitized provider errors, rate limiting, shared-evaluation opt-in and query-free new legacy metrics. New legacy records expire after 30 days; older records require a separate retention migration.
- Existing tool routes and deployment URLs retained. Legacy summarizer now locally enforces the requested output budget, signals trimming, and rejects inputs exceeding its six-map-chunk limit rather than silently omitting content.

## Known limits
- Optimizer is extractive; hybrid embeddings may fall back to lexical ranking. Approximate tokenizers cannot guarantee a model's true token count. Budget excludes system messages and output tokens.
- Cancellation prevents later stages and closes the stream; an in-flight provider or embedding operation may finish before the server releases its slot.
- Evidence-string retention is not semantic correctness or a prompt-injection defense. LLM judge output is not ground truth.
- Free host cold starts, memory, quotas and model entitlement can vary. Shared evaluation is disabled for v2 unless explicitly enabled.
- No npm distribution, multi-tenant auth, durable jobs, distributed quota store or external penetration test.
- Do not upload secrets; optional LLM evaluation forwards context to an external provider. Keys entered in Settings live only in React state and clear on refresh.

## Release verification checklist
- [x] Server regression tests pass locally.
- [x] Frontend regression tests and production build pass locally.
- [x] Synthetic benchmark respects every case's budget.
- [x] Official MCP client discovers tools and calls a local tool.
- [x] GitHub CI passed the initial V2 release commit (3ad5450); follow-up commits must pass their own checks.
- [x] Initial V2 release served by both production hosts; keyless optimization and SSE passed.
- [x] Groq live summarization request succeeded on openai/gpt-oss-20b.
- [x] Live four-pair raw-versus-optimized LLM evaluation pilot, independently scored against gold answers; not statistically conclusive.
- [x] Real-world annotated retrieval benchmark with stronger BM25 baseline; large blinded answer grading remains open.
- [x] Automated mobile Lighthouse, accessibility, security regression and bounded local concurrency checks (see Phase 9 audit).
- [ ] Production field performance, external penetration test, sustained multi-user production capacity and larger blinded answer-quality experiment.

Keep the previous production deployment available for rollback. Set Render root to server and Vercel root to client; do not change paid plans or rotate credentials automatically. Deploy backend first when coordinating a manual release. Check /api/health and /api/v2/status, then keyless optimization and SSE. Roll back on persistent 5xx or contract mismatch.

## Phases 10–17 (2.1 release candidate)
See [implementation and measured evidence](PHASES_10_17.md) and [changelog](../CHANGELOG.md). Phase 10–15 code deliverables are implemented; Phase 11, 15, 16 and 17 have external validation or release gates remaining. Do not mark them fully validated from authored fixtures, local bursts or a single retrieval dataset.

### Phase 16 validation extension
[Independent public-data and developer integration study](REAL_WORLD_VALIDATION.md): HotpotQA and SciFact, 500 evaluation cases, 3,000 method/budget runs, six executable client journeys and a voluntary external pilot. This is broader empirical evidence, not independent human adoption.

## Phases 18–20
[Advanced retrieval engines and regression evidence](PHASES_18_20.md): adaptive and graph routes implemented and measured; optional BGE integration implemented but real model inference smoke not verified because the runtime triggered a security review. Stable fusion remains default.
