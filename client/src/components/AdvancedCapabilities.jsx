import { NavIcon } from "./NavIcon.jsx";

const REPO = "https://github.com/Zephyrex21/context-engineering-toolkit";

const FEATURES = [
  { id: "learned", icon: "pipeline", title: "Learned Strategy Router", status: "Experimental", description: "A compact trained linear model predicts when graph retrieval may outperform rank fusion, without another LLM call.", action: "Explore learned routing", target: "studio" },
  { id: "lingua", icon: "compress", title: "LLMLingua-2 Compression", status: "Optional · not live", description: "Model-guided clause selection adapter with exact-span fallback and tokenizer budget checks. Local model validation is pending.", action: "Explore compression", target: "studio" },
  { id: "verify", icon: "evaluate", title: "Context Integrity & Conflict Signals", description: "Check source offsets and pinned instructions, and surface candidate numeric or polarity disagreements with source evidence.", action: "Explore verification", target: "studio" },
  { id: "adaptive", icon: "pipeline", title: "Adaptive Context Engine", description: "Route each query to rank fusion, graph retrieval or an eligible semantic path based on its structure and token budget.", action: "Explore adaptive routing", target: "studio" },
  { id: "graph", icon: "context", title: "Multi-hop Graph Retrieval", description: "Follow up to two hops of cross-source lexical associations to surface related evidence beyond the initial matches.", action: "Explore graph retrieval", target: "studio" },
  { id: "neural", icon: "summarize", title: "Neural Ranking", status: "Optional · not live", description: "BGE embeddings and cross-encoder reranking adapters with lexical fallback. Local model inference still requires runtime validation.", action: "Read model architecture", href: REPO + "/blob/main/docs/PHASES_18_20.md" },
  { id: "budget", icon: "tokens", title: "Budget-aware Optimization", description: "Remove redundant passages, preserve pinned sources and retain original source offsets within the selected tokenizer budget.", action: "Explore context optimization", target: "studio" },
  { id: "trace", icon: "evaluate", title: "Live Execution & Evidence", description: "Inspect streamed stage timings, selected routes, retained evidence strings and the source of every extracted segment.", action: "Explore execution tracing", target: "studio" },
  { id: "benchmark", icon: "dashboard", title: "Reproducible Evaluation", description: "Compare retrieval strategies on SQuAD 2.0, HotpotQA and SciFact, with real-data metrics, baselines and documented limitations.", action: "Explore benchmarks", target: "benchmarks" },
];

function FeaturePreview({ id }) {
  // These are explanatory diagrams, not measurements or live run results.
  return <div className={`cap-preview cap-preview-${id}`} aria-hidden="true">
    {(id === "adaptive" || id === "learned") && <div className="cap-router">
      <span className="cap-node">Query</span><span className="cap-connector" />
      <span className="cap-node cap-node-primary">Router</span><span className="cap-connector" />
      <div className="cap-routes"><span>Fusion</span><span className="cap-active">Graph</span><span>Semantic</span></div>
    </div>}
    {id === "graph" && <div className="cap-graph">
      <span className="cap-node cap-node-primary">Seed</span><span className="cap-connector" />
      <div className="cap-graph-middle"><span className="cap-node">Source A</span><span className="cap-node">Source B</span></div>
      <span className="cap-connector" /><span className="cap-node cap-node-primary">Evidence</span>
    </div>}
    {id === "neural" && <div className="cap-neural">
      <div className="cap-vector">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ "--cell-alpha": [0.18, 0.45, 0.8, 0.32][i % 4] }} />)}</div>
      <span className="cap-connector" /><div className="cap-rank-list"><span><i style={{ "--bar": "88%" }} /></span><span><i style={{ "--bar": "64%" }} /></span><span><i style={{ "--bar": "42%" }} /></span></div>
    </div>}
    {(id === "budget" || id === "lingua") && <div className="cap-budget">
      <div><span>Source</span><div className="cap-budget-blocks">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div></div>
      <div><span>Within budget</span><div className="cap-budget-blocks cap-budget-kept">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div></div>
    </div>}
    {(id === "trace" || id === "verify") && <div className="cap-trace">{["Rank", "Pack", "Verify"].map((label) => <span key={label}><i /><span>{label}</span><b>✓</b></span>)}</div>}
    {id === "benchmark" && <div className="cap-benchmark">{["SQuAD 2.0", "HotpotQA", "SciFact"].map(label => <span key={label}><i />{label}</span>)}<span className="cap-comparison">BM25 / Studio</span></div>}
  </div>;
}

export function AdvancedCapabilities({ onNavigate }) {
  return (
    <section className="home-reveal cap-section" aria-labelledby="advanced-capabilities-heading">
      <div className="cap-section-header">
        <div>
          <h2 id="advanced-capabilities-heading">Advanced capabilities</h2>
          <p>Go beyond basic context selection with intelligent retrieval, inspectable optimization and evidence-driven evaluation.</p>
        </div>
      </div>
      <div className="cap-grid">
        {FEATURES.map(feature => (
          <article className={`cap-card cap-card-${feature.id} home-card`} key={feature.id}>
            <div className="cap-card-top">
              <span className="cap-icon" aria-hidden="true"><NavIcon type={feature.icon} /></span>
              {feature.status && <span className="cap-status">{feature.status}</span>}
            </div>
            <FeaturePreview id={feature.id} />
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
            {feature.href ? <a className="cap-action" href={feature.href}>{feature.action}<span aria-hidden="true">↗</span></a> :
              <button type="button" className="cap-action" onClick={() => onNavigate(feature.target)}>{feature.action}<span aria-hidden="true">↗</span></button>}
          </article>
        ))}
      </div>
      <div className="cap-integrations">
        <span className="cap-icon" aria-hidden="true"><NavIcon type="tokens" /></span>
        <div><h3>Build with the engine</h3><p>REST API, streaming SSE, JavaScript &amp; Python SDKs, CLI and MCP server.</p></div>
        <a className="cap-action" href={REPO + "#getting-started"}>Developer documentation <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  );
}
