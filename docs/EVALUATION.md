# Real-data evaluation (Phase 8)

## Dataset and provenance
SQuAD 2.0 development data, by Pranav Rajpurkar, Robin Jia and Percy Liang (2018), distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Official dataset / paper](https://rajpurkar.github.io/SQuAD-explorer/). This is an adapted retrieval experiment, not the official SQuAD leaderboard task. We retrieve the official JSON at run time; its SHA-256 is pinned in the source. The dataset text is not vendored. Per-case reports contain IDs, article titles, numeric metrics and no source passages.

## Protocol
- Deterministic SHA-256 ordering with seed `context-studio-squad-v1`; 80 answerable and 20 unanswerable development questions. Not a held-out test set or a representative estimate of all contexts.
- Each question is supplied its original paragraph plus up to seven same-article distractors. Their order is deterministically shuffled. Rankers never receive the annotated answers or gold paragraph ID.
- GPT-4 cl100k tokenizer; 96 and 192 source-context token budgets. Prefix truncation, BM25 (k1=1.2, b=0.75) and Studio fast TF-IDF are compared under the same budgets; BM25 and Studio use the same segmentation.
- Gold-span recall means at least one annotated answer's original character span is covered by a retained segment of the original answer paragraph. Duplicate answer text in unrelated paragraphs does not count. A span split across segments is conservatively counted as a miss. Unanswerable cases are excluded from recall: adding distractors might change their answerability.
- Budget compliance uses recounting of actual output strings. Median reduction is relative to all raw paragraphs. Timing is measured on the local engine; no network or model latency is included.
- Optional live pilot uses the first answerable IDs in the fixed ordering, budget 96, same provider for raw and engineered contexts, and SQuAD-style normalized exact match/token F1 against all human answer aliases. The legacy endpoint uses a concise free-form answer prompt (not extractive-only), so EM can penalize explanatory wording. No gold answer is included in the answer prompt. The pilot is deliberately small to protect free quotas; failures are recorded, not discarded silently. No claim about abstention or injection resistance is made.

## Results: 100 questions × 2 budgets × 3 methods
| Method | Recall @96 | Recall @192 | Budget compliance |
|---|---:|---:|---:|
| Prefix | 12.5% | 21.25% | 100% |
| BM25 | 85.0% | 90.0% | 100% |
| Studio fast | 82.5% | 90.0% | 100% |

Studio matches BM25 at 192 tokens, and trails it by 2.5 percentage points at 96. Median Studio reduction: 92.7% / 85.4%, respectively. These are context-retention metrics, **not model accuracy**. The current engine is not superior to BM25 on this sample. Future changes should use a separate tuning sample and a larger held-out evaluation.

## Reproduce
```bash
curl -fL https://rajpurkar.github.io/SQuAD-explorer/dataset/dev-v2.0.json -o /tmp/squad-dev.json
cd server
npm ci
npm run benchmark:real -- --dataset /tmp/squad-dev.json --write
# Optional authorized, quota-bounded real provider pilot (4 paired calls to the demo):
npm run benchmark:real -- --dataset /tmp/squad-dev.json --live-only --live-url https://context-toolkit-server.onrender.com --limit 4 --write
```
Run `--check` to gate the baseline gold-span recall floors and budget compliance. Do not use the small dev sample to claim generalization. [Per-case results](../server/benchmarks/real-results.json). Dataset-derived metric records are attributed to SQuAD; original project code remains MIT.

### Live pilot snapshot
Four of four paired requests completed using Groq `openai/gpt-oss-20b`. At 96 tokens, mean normalized answer F1 was 46.70% raw versus 59.92% Studio; exact match was 25% for both. Token savings across pairs: 90.7–95.3% (question included in the backend token estimate). One pair lost F1 after compression. This is a tiny descriptive pilot, not statistically reliable evidence of superiority. All per-case metrics and model identity are in the report.

## Phase 9 regression note

The segmentation performance change passed the same 600-run retrieval regression without changing aggregate gold-span recall or budget compliance. The four-pair live answer-quality pilot above is a Phase 8 snapshot; Phase 9 adds separate system instructions and structured source evidence, so its provider outputs require a fresh answer-quality study before claiming equivalence.

## Advanced retrieval experiment (2.1)
The historical results above use the classic strategy. See [the new 1,000-question, 10,000-run experiment](PHASES_10_17.md) for the separate fusion study, confidence intervals, raw data and multi-model runner.
