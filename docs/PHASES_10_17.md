# Context Intelligence Studio 2.1 — release candidate evidence
## Advanced retrieval and evaluation (10–12)
The default ranker uses query-local BM25, stemmed lexical/coverage features, TF-IDF, and rank fusion. Optional local semantic embeddings augment balanced/fidelity modes when available. BM25 and classic are selectable baselines. Auto chooses a bounded execution mode; fidelity suppresses near duplicates while guarding numeric and negation changes. All returned context is extractive, with source offsets and exact budget checks. Quality diagnostics are lexical heuristics, not correctness scores.

### Reproducible evaluation
SQuAD 2.0 development set, official dataset checksum `80a5225e94905956a6446d296ca1093975c4d3b3260f1d6c8f68bc2ab77182d8`. Fixed sampling: 1,000 question IDs disjoint from Phase 8 (800 answerable, 200 unanswerable); article overlap is possible. Five methods, two budgets, 10,000 runs. Same-topic distractors, identical queries and budgets. Gold answer spans are used only for scoring. Recall counts questions with a complete annotated source span in retained evidence. MRR is the reciprocal position of the first gold-bearing retained segment. Unanswerable questions contribute to budget compliance, not retrieval recall. Paired bootstrap uses 1,000 replicates and a fixed PRNG seed.

| Method | Recall @96 | Recall @192 | MRR @96 | MRR @192 |
|---|---:|---:|---:|---:|
| Prefix | 8.25% | 15.38% | .081 | .125 |
| BM25 | 88.25% | 92.75% | .823 | .836 |
| TF-IDF | 85.75% | 91.13% | .786 | .801 |
| Classic | 86.13% | 91.13% | .800 | .814 |
| Fusion | 89.13% | 93.63% | .835 | .849 |

Fusion gains +0.875 percentage points versus BM25 at both budgets; paired 95% bootstrap intervals are [0, 1.875] points at 96 and [0.25, 1.75] at 192. The lower-budget result does not establish a strictly positive gain. This is a single benchmark, not universal superiority. Budget compliance: 100% for all methods and budgets. Fusion median reduction: 92.54% and 85.08%; median local engine latency: 27 and 37 ms (baseline latency excludes shared segmentation, so latency is not a fair direct comparison). Previously reported Phase 8 results are preserved separately.

```bash
cd server
npm ci
npm run benchmark:advanced -- --questions 1000 --write
npm run benchmark:real -- --check
npm run benchmark:cases
```

Summary: [advanced-results.json](../server/benchmarks/advanced-results.json). Raw per-case evidence: [advanced-rows.json.gz](../server/benchmarks/advanced-rows.json.gz). The dataset is deliberately not vendored. Run with `--dataset /path/to/dev-v2.0.json` for offline reproducibility.

The resumable paired-answer script can measure 200 raw/optimized question pairs per model using SQuAD EM/F1, alternating call order. It requires explicit opt-in and a local provider key:
```bash
npm run benchmark:paired -- --provider groq --max-pairs 200 --output groq-results.local.json --run
npm run benchmark:paired -- --provider gemini --max-pairs 200 --output gemini-results.local.json --run
```
Do not run against shared production quota. A provider run was NOT conducted for this release candidate; the prior four-question pilot is still the only live answer-quality evidence. Cross-dataset evaluation, genuine semantic embedding comparisons and independent replication remain open.

## Workspace and distribution (13–14)
Studio adds strategy selection, original/optimized comparison, source filtering, 20-row provenance pagination and quality diagnostics. Benchmarks shows the complete advanced experiment with confidence intervals. JavaScript SDK is locally packable and installable (`npm install ./server/sdk`), including a remote CLI (`context-studio --help`). Python client: `pip install ./packages/python`. Local offline CLI and MCP retained. Dockerfile supports keyless CPU mode. Registry publishing and a container runtime smoke test require separate release verification.

## Reliability and validation (15–16)
Anonymous per-process counters and request IDs, strict pin type validation, and bounded concurrency checks. Source contents, credentials and IPs are not recorded by the telemetry component. The 60-request local burst (four concurrent clients, two optimizer slots) produced 30 successful requests, 30 intentional 503 backpressure responses, zero unexpected responses; p50 360 ms and p95 753 ms in this shared test environment. This is not a sustained production load or external penetration test. Both dependency audits reported zero known vulnerabilities at the time of testing.

Five self-authored workflow fixtures (code migration, support RAG, research, conversation, agent memory) retain 100% of explicitly checked facts and preserve source offsets, with 97.7–98.2% token reduction on deliberately noisy inputs. These are regression fixtures, not independent developer case studies. Results: [case-study-results.json](../server/benchmarks/case-study-results.json).

## Stable release gate (17)
The source is a **2.1 release candidate**. Before declaring stable: confirm deployment smoke on both hosting services; verify real-provider entitlement and 200+ paired questions on multiple models; add independently collected workflow examples; run sustained staging load and independent security review; publish packages and tag the proven commit. Do not infer a production SLA or answer-quality improvement from the controlled benchmark. Free-tier hosting remains unchanged.
