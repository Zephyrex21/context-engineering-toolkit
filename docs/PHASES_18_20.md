# Context Intelligence Studio 2.2 — adaptive, semantic and graph retrieval

## Phase 18 — adaptive route selection
The new explicit strategy "adaptive" applies deterministic rules based on query terms, relational cues, source count, mode and budget. It routes constrained/simple queries to fusion, multi-source relational queries with available budget to bounded graph retrieval, and eligible longer non-fast requests to optional local semantic ranking. It is a heuristic router, not a trained classifier. The API returns the selected route, reason, graph statistics and model/fallback state. Stable fusion, BM25, and classic remain unchanged; fusion remains the default while the new strategies are evaluated.

## Phase 19 — optional semantic embedding and cross-encoder
- BGE-small-en-v1.5 ONNX, quantized CPU, CLS pooling, normalized embeddings and query instruction, reranks at most 48 lexical candidates using reciprocal rank fusion.
- Optional BGE-reranker-base ONNX cross-encoder scores at most the top 16 candidates with query/document pairs, in batches of four. A failed reranker retains dense fusion when available.
- Separate worker, at most one concurrent neural task, 5–45 second deadline (default 20), cancellation terminates the worker. Any unavailable/busy/failed model path returns the lexical fallback. Weights are loaded only when requested; free-tier production does not enable these models.
- Neural inference requires operator opt-in. Offline model loading is the default; only explicit ADVANCED_MODELS_DOWNLOAD=true allows remote model weight downloads. The underlying ONNX runtime may have its own network/telemetry behavior, which must be reviewed in the operator environment. Do not send private context to a server you do not trust.

Model cards: [BGE-small-en-v1.5](https://huggingface.co/Xenova/bge-small-en-v1.5), [BGE-reranker-base](https://huggingface.co/Xenova/bge-reranker-base). The real-weight smoke attempt was blocked by the execution environment's security review due to unexpected runtime telemetry. No neural accuracy or model-load success is claimed. Adapter, strategy routing, validation and failure behavior are tested with injected model outputs. An authorized, reviewed offline runtime test remains necessary before enabling the neural route in production.

For an operator-approved environment with pre-provisioned model weights:
    cd server
    ADVANCED_MODELS=local ADVANCED_RERANKER=true npm run benchmark:neural-smoke

This exits nonzero if real inference does not complete. Do not use this command until runtime/network/telemetry requirements are reviewed and approved. If a model is unavailable, use fusion or graph without neural dependencies.

## Phase 20 — bounded graph retrieval
A query-local chunk association graph links rare shared capitalized terms and adjacent lexical phrases across sources. Frequent hub terms are suppressed, postings capped, outgoing degree capped at eight, and propagation starts from up to five query-relevant seeds and stops after two hops. Graph score boosts connected chunks without generating new facts. Every selected chunk retains original source ID and exact offsets; association trace graphPath is not a claim of verified knowledge-graph relationships. The graph is ephemeral and stores no source text between requests.

## Paired public-data regression
80 previously evaluated cases (first 40 HotpotQA validation examples and first 40 SciFact test claims), 192/384-token budgets, archived fusion as baseline. 320 new adaptive/graph runs, 480 total comparisons including baseline. Neural inference disabled. This is an engineering regression on known examples, not independent holdout evidence. HotpotQA recall measures full supporting sentence coverage; SciFact measures relevant document presence.

| Dataset / budget | Fusion recall | Adaptive recall | Graph recall | Fusion complete | Adaptive complete | Graph complete |
|---|---:|---:|---:|---:|---:|---:|
| HotpotQA / 192 | 55.50% | 58.00% | 55.92% | 30.00% | 32.50% | 25.00% |
| HotpotQA / 384 | 67.54% | 68.79% | 70.58% | 42.50% | 45.00% | 50.00% |
| SciFact / 192 | 76.25% | 76.25% | 78.12% | 75.00% | 75.00% | 75.00% |
| SciFact / 384 | 86.12% | 86.12% | 80.00% | 82.50% | 82.50% | 77.50% |

All 480 results passed budget and provenance checks. Adaptive routed 11/40 HotpotQA and 2/40 SciFact cases to graph at both budgets. These mixed results support optional graph routing, not universal superiority. In particular, graph-only at 384 tokens loses 6.125 points of SciFact document recall. Do not promote it globally. Full model benchmark, held-out validation, independent developer feedback and production performance remain separate gates.

Reproduce using the same checksum-verified dataset directory described in [REAL_WORLD_VALIDATION.md](REAL_WORLD_VALIDATION.md):
    cd server
    npm run benchmark:advanced-engine -- --dataset-dir /tmp/studio-validation --write

[Summary](../server/benchmarks/advanced-engine-results.json) · [per-case metrics](../server/benchmarks/advanced-engine-rows.json.gz).
