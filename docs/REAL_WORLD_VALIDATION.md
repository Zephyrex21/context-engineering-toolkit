# Independent public-data validation and developer workflows

This study measures how well the existing context optimizer preserves evidence on public tasks beyond SQuAD, plus actual local integration journeys. It does not measure independent developer adoption, commercial usage or generated-answer quality. No LLM provider keys, private documents or paid services are used.

## Protocol

- **HotpotQA:** [official dataset](https://hotpotqa.github.io/), distractor validation split, first 200 rows (indices 0–199) from the Hugging Face dataset viewer. All supplied passages remain in their original order; gold passages are supplied by the distractor benchmark itself. Supporting sentence macro-recall credits a labeled sentence only when all non-whitespace source characters are covered by the returned provenance ranges; complete evidence requires all labeled sentences. This is not answer generation or full-wiki search.
- **SciFact:** [BEIR SciFact](https://huggingface.co/datasets/BeIR/scifact), all 300 labeled test claims, 5,183 document corpus. A global lexical BM25 index retrieves the top ten documents without injecting gold documents. The measured recall counts a relevant document when at least one segment from that document survives; it does not establish that the supporting or refuting sentence was retained. Missing gold documents count as misses, not exclusions.
- **Methods:** prefix truncation, BM25 chunk ranking, and unmodified Studio 2.1 lexical rank fusion. Each receives identical query, source set and 192/384-token budget. Gold labels are used exclusively in scoring. Token counts are exact GPT-4 tokenizer counts. Three methods and two budgets across 500 cases produce 3,000 runs.
- **Reported measures:** macro-recall, all-evidence/complete recall, hit rate, exact budget compliance, provenance validity, median reduction and latency; paired bootstrap interval (1,000 fixed-seed replicates) against BM25. These intervals are descriptive, not corrections for multiple comparisons. No tuning against these validation examples was performed.
- Dataset bytes are checksum-verified before evaluating. Raw rows contain case IDs and metrics, not copied public passages or answer texts.

## Reproduce

From project root, using the public dataset providers:
```bash
mkdir -p /tmp/studio-validation
curl -fLsS 'https://datasets-server.huggingface.co/rows?dataset=hotpotqa%2Fhotpot_qa&config=distractor&split=validation&offset=0&length=100' -o /tmp/studio-validation/hotpot-0.json
curl -fLsS 'https://datasets-server.huggingface.co/rows?dataset=hotpotqa%2Fhotpot_qa&config=distractor&split=validation&offset=100&length=100' -o /tmp/studio-validation/hotpot-100.json
curl -fLsS 'https://public.ukp.informatik.tu-darmstadt.de/thakur/BEIR/datasets/scifact.zip' -o /tmp/studio-validation/scifact.zip
unzip -q /tmp/studio-validation/scifact.zip -d /tmp/studio-validation
cd server
npm ci
npm run benchmark:external -- --dataset-dir /tmp/studio-validation
npm run benchmark:integration
```
Dataset viewer response bytes may change upstream; the script deliberately fails on any checksum mismatch rather than silently changing the sample. See [checksums](../server/benchmarks/external-cases.js), [summary](../server/benchmarks/external-results.json), [compressed raw rows](../server/benchmarks/external-rows.json.gz).

## Developer integration trials

Six real automated client paths use the repository's public OpenAPI specification and a fixed factual question. The JavaScript SDK, Python SDK, remote CLI, local CLI, MCP stdio, and HTTP SSE all verify exact provenance, evidence and budget compliance. The tests use a local process and do not contact outside providers. [Recorded integration metrics](../server/benchmarks/workflow-integration-results.json). This constitutes integration testing, not six independent users.

## External pilot protocol

Recruit volunteers who work on RAG, coding agents, research, or document workflows. Ask each to run at least three public/synthetic workloads, compare against their usual context preparation, then report version, original/final tokens, budget, evidence retention, task outcome, ease of integration and failures. The [voluntary GitHub issue template](https://github.com/Zephyrex21/context-engineering-toolkit/issues/new?template=validation.yml) explicitly disallows private prompts, personal information, credentials, and customer material. Reports are public; consent is required for aggregate reporting. No data collection is automatic.

Acceptance targets (not yet achieved): at least five independent volunteers, at least 15 completed workloads, preserve failure reports, report medians and sample sizes, and collect independent case studies. Record actual participation only; zero external participant reports were collected during this implementation.

## Measured cross-dataset results

| Dataset / budget | Prefix recall | BM25 recall | Fusion recall | Fusion complete evidence | Fusion median reduction |
|---|---:|---:|---:|---:|---:|
| HotpotQA / 192 | 12.72% | 58.16% | 57.38% | 26.50% | 84.96% |
| HotpotQA / 384 | 28.67% | 70.09% | 70.12% | 42.50% | 69.93% |
| SciFact / 192 | 52.48% | 65.81% | 66.81% | 64.67% | 94.16% |
| SciFact / 384 | 59.65% | 74.71% | 74.07% | 72.00% | 88.27% |

All 3,000 method-budget runs passed exact token limits and source provenance checks. SciFact candidate recall @10 is 79.09%; this bounds the second-stage attainable document recall. Fusion is competitive with BM25, but the four paired 95% confidence intervals all cross zero. It does not consistently outperform BM25, and complete multi-hop evidence remains relatively low. These results are a reason to prioritize multi-hop coverage and candidate recall, not a basis for a universal superiority claim.

Six of six automated integration journeys passed, with 997 original tokens, 256 retained tokens, complete required evidence and valid original offsets (74.3% reduction). Independent developer validation remains pending.
