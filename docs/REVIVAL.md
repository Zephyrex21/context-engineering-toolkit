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
- [ ] Live raw-versus-optimized LLM evaluation and independent answer grading.
- [ ] Independent real-world annotated QA benchmark, stronger baselines, blinded answer grading.
- [ ] Mobile, keyboard, accessibility, Lighthouse and multi-user load/security checks.

Keep the previous production deployment available for rollback. Set Render root to server and Vercel root to client; do not change paid plans or rotate credentials automatically. Deploy backend first when coordinating a manual release. Check /api/health and /api/v2/status, then keyless optimization and SSE. Roll back on persistent 5xx or contract mismatch.
