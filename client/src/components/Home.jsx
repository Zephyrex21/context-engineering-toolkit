import { NAV_GROUPS } from "../tabsConfig.js";
import { NavIcon } from "./NavIcon.jsx";
import { Logo } from "./Logo.jsx";

const HIGHLIGHTS = [
  { label: "Infrastructure cost", value: "Free-first" },
  { label: "Workspace", value: "9 tools" },
  { label: "Core engine", value: "Keyless" },
];

const STEPS = [
  { icon: "context", label: "Select", detail: "Chunk a document and keep only what's relevant to the question." },
  { icon: "compress", label: "Compress", detail: "Strip redundancy, trim to budget — no LLM, no cost." },
  { icon: "summarize", label: "Summarize", detail: "Only spend an LLM call if extraction genuinely fell short." },
  { icon: "evaluate", label: "Evaluate", detail: "Prove it: raw vs. engineered, real answers, side by side." },
];

function requiresLLMLabel(value) {
  if (value === false) return { text: "Runs locally", tone: "text-safe bg-safe/10" };
  if (value === true) return { text: "Needs an LLM key", tone: "text-gauge bg-gauge/10" };
  return { text: "LLM used when configured", tone: "text-mute bg-line/40" };
}

export function Home({ onNavigate }) {
  const toolItems = NAV_GROUPS.flatMap((g) => g.items);

  return (
    <div className="flex flex-col gap-16">
      <section className="studio-hero grid lg:grid-cols-2 gap-8 items-center">
        <div className="space-y-5"><Logo size={56}/><h1 className="studio-heading">Make every token <span>count.</span></h1><p className="text-lg text-mute leading-relaxed max-w-xl">Engineer context that matters. Rank multi-source evidence, enforce token budgets, and verify what survives — before it reaches your model.</p><div className="flex flex-wrap gap-3"><button className="studio-primary" onClick={()=>onNavigate("studio")}>Launch Studio</button><button className="rounded-xl border border-line px-5 py-3 text-sm font-medium" onClick={()=>onNavigate("pipeline")}>Run the Pipeline</button><button className="text-sm px-3 text-mute" onClick={()=>onNavigate("dashboard")}>View Dashboard</button></div></div>
        <div className="studio-visual" aria-label="Illustration of context optimization"><div className="visual-column"><small>Source context</small>{[0,1,2,3,4,5,6].map(i=><div key={i} className="visual-line" style={{width:`${65+i%3*13}%`,animationDelay:`${i*.15}s`}}/>)}</div><div className="visual-core"><Logo size={64}/><span>Optimize</span></div><div className="visual-column"><small>Verified context</small>{[0,1,2].map(i=><div key={i} className="visual-line retained" style={{width:`${85-i*9}%`,animationDelay:`${i*.25}s`}}/>)}</div></div>
      </section>

      {/* Highlights */}
      <section className="grid grid-cols-3 gap-3 sm:gap-4 max-w-xl">
        {HIGHLIGHTS.map((h) => (
          <div
            key={h.label}
            className="rounded-2xl bg-surface border border-line p-4 shadow-card dark:shadow-card-dark flex flex-col gap-1"
          >
            <span className="text-xl sm:text-2xl font-mono text-gauge tabular">{h.value}</span>
            <span className="text-[11px] text-mute leading-snug">{h.label}</span>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section className="flex flex-col gap-5">
        <h2 className="text-[13px] tracking-[0.18em] text-mute uppercase font-medium">
          How the pipeline works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((step, i) => (
            <div
              key={step.label}
              className="rounded-2xl bg-surface border border-line p-4 shadow-card dark:shadow-card-dark flex flex-col gap-2"
            >
              <div className="flex items-center gap-2 text-gauge">
                <NavIcon type={step.icon} />
                <span className="text-[11px] font-mono text-mute">0{i + 1}</span>
              </div>
              <span className="text-[14px] font-medium text-ink">{step.label}</span>
              <p className="text-[12px] text-mute leading-relaxed">{step.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tool grid */}
      <section className="flex flex-col gap-5">
        <h2 className="text-[13px] tracking-[0.18em] text-mute uppercase font-medium">
          Every tool, on its own
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {toolItems.map((item) => {
            const badge = requiresLLMLabel(item.requiresLLM);
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="text-left rounded-2xl bg-surface border border-line p-5 shadow-card dark:shadow-card-dark hover:-translate-y-0.5 hover:shadow-glass transition-all flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-gauge/10 text-gauge">
                    <NavIcon type={item.icon} />
                  </span>
                  <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full ${badge.tone}`}>
                    {badge.text}
                  </span>
                </div>
                <div>
                  <div className="text-[15px] font-medium text-ink mb-1">{item.label}</div>
                  <p className="text-[12.5px] text-mute leading-relaxed">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Why $0 */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-card dark:shadow-card-dark flex flex-col gap-2 max-w-2xl">
        <h2 className="text-[13px] tracking-[0.18em] text-mute uppercase font-medium">
          Free-tier-first architecture
        </h2>
        <p className="text-[13px] text-mute leading-relaxed">
          Local embeddings mean selection costs nothing no matter how many times you run it.
          Extractive compression is pure computation — zero API calls. The LLM only gets involved
          when the free path genuinely isn't enough. Gemini and Groq's free tiers, MongoDB Atlas's
          free tier, and free hosting on Render and Vercel can support the demo. Provider availability and quotas vary; no paid plan is required for extractive optimization.
        </p>
      </section>
    </div>
  );
}
