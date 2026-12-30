# Phase 9 — Performance and security assessment

## Reproduce
Node.js 24, CPU only (the ONNX install configuration skips optional GPU binaries).

```bash
cd server
npm ci
npm test
npm run benchmark:load
npm audit --audit-level=high
cd ../client
npm ci
npm test
npm run build
npm audit --audit-level=high
```

The [quality workflow](../.github/workflows/quality.yml) runs both dependency audits, the local load check and mobile Lighthouse on the production build of Home, Studio and Benchmarks with a loopback backend. Reports are uploaded as artifacts; homepage performance floor 80, accessibility 95, best practices 90, SEO 95. These are regression floors, not the aspirational 95+ performance target. Lab scores vary with hardware, throttling and execution contention; they are not field Core Web Vitals.

## Measurements

- Bounded segmentation on a 32,400-character input: 3,712 ms before, 801 ms after (one local sample per version, 78.4% lower elapsed time). Regression checks validate Unicode offsets, chunk bounds and evidence retention.
- Local load check: 24 requests in six groups of four, with two optimizer slots: 12 successful, 12 deliberate HTTP 503 responses with retry guidance, zero unexpected failures; successful response p50 268 ms, p95 491 ms, sampled process RSS 254 MB in the first run. A repeat against the final dependency tree recorded p50 192 ms, p95 633 ms, RSS 223 MB, with identical status counts. Warm lexical runs, single local process, not production capacity.
- Real SQuAD benchmark regression: 100% budget compliance, identical aggregate Studio gold-span recall of 82.5% (96 tokens) and 90% (192 tokens).
- Initial dependency audit (all dependencies): 17 flagged server packages, 12 client. After patching and migrating to maintained Express 5, Mongoose 9, Transformers.js 4 and updated frontend tools: **zero known npm audit vulnerabilities** on both lockfiles at assessment time. This does not establish absence of undiscovered or application-level vulnerabilities.
- Frontend: deferred legacy tools and heavy chart module, removed external blocking fonts, restored stable initial navigation and primary Studio/Benchmarks routes. Mobile reduces decorative motion and large blurred layers. The pre-change Home audit returned 83 performance, 95 accessibility, 96 best practices, 100 SEO (mobile simulated). The final mobile lab results below were measured with Lighthouse 13 and Chromium on a local production build, with the loopback lexical backend. Each route is a single simulated mobile run and not a production field measurement.

| Route | Performance | Accessibility | Best practices | SEO | CLS | LCP |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 94 | 100 | 100 | 100 | 0 | 2.3 s |
| Studio | 84 | 100 | 100 | 100 | 0 | 3.1 s |
| Benchmarks | 80 | 100 | 100 | 100 | 0 | 2.5 s |

The final initial JS entry is 232.83 kB (72.44 kB gzip), versus 283.48 kB (79.59 kB gzip) before the change; Studio and Benchmarks are deliberately eager to avoid route-level CLS. The 95 performance target remains unmet.

Production smoke test for commit `002550f`: Vercel served the new CSP and security headers; Render deployment live, MongoDB connected, keyless optimization returned budget-compliant context retaining the requested evidence, SSE emitted stage and result events, disallowed Origin returned HTTP 403. Main Tests workflow passed; the quality workflow also verifies repeatable security and performance checks.

## Threat model and controls

| Threat | Implemented control | Remaining limitation |
| --- | --- | --- |
| Resource exhaustion | JSON and input limits, bounded segmentation and legacy/v2 concurrency, request deadlines; reject excess with 503 | In-process limits, no distributed quota or DDoS protection |
| Cross-origin browser requests | Explicit allowlist, preflight handling, CSP and frame restrictions | CORS is not authentication; direct HTTP clients can call the public demo |
| Malformed requests | Validate media type, shape, tokenizer, provider, parameter ranges, body size, and bounded chunk overrides | Further application-specific fuzzing is recommended |
| Exposure of submitted inputs or keys | No-store response headers, no raw error stacks, BYOK explicit browser storage or volatile state (2.3; not encrypted, origin scripts can read it), no new Studio persistence | Providers receive submitted data if evaluation enabled; no secret or personal-data upload recommended |
| Prompt manipulation | Separate system instruction from structured evidence; strict judge-score parser and bounded outputs | LLM is not a security boundary; injection resistance is not proved |
| Abandoned requests | SSE cancellation, bounded deadlines, abort propagated to supported provider calls | Native synchronous computations cannot be interrupted mid-call |
| Dependency vulnerabilities | Updated lockfiles, high-severity audit gate in CI | Public advisories are incomplete; audit does not substitute for a penetration test |

## Remaining release gates
- Sustained field RUM and mobile performance at the 95+ aspirational threshold.
- Independent penetration testing, high-volume and multi-instance capacity testing, distributed quotas if public demand increases.
- Production free-host cold-start and model availability vary; no paid upgrade or external load test was performed.
- Larger provider QA evaluation with confidence intervals; rerun after prompt changes.
