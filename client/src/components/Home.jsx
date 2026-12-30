import { useEffect, useRef, useState } from "react";
import { NAV_GROUPS } from "../tabsConfig.js";
import { NavIcon } from "./NavIcon.jsx";
import { Logo } from "./Logo.jsx";
import { AdvancedCapabilities } from "./AdvancedCapabilities.jsx";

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

const HERO_WORDS = ["count.", "matter.", "work.", "useful.", "relevant."];
const SOURCE_WIDTHS = [80, 95, 64, 90, 76, 56];
const OUTPUT_WIDTHS = [94, 79, 66];

function ContextFlow({ paused, onToggle }) {
  return (
    <figure className="home-flow" aria-label="Illustration of source context being ranked, compressed and verified">
      <div className="home-flow-header">
        <figcaption><span className="home-flow-dot" /> Context optimization</figcaption>
        <button type="button" className="home-motion-toggle" aria-pressed={paused} aria-label={paused ? "Play homepage animations" : "Pause homepage animations"} onClick={onToggle}>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {paused ? <path d="m7 4 9 6-9 6V4Z" /> : <><path d="M7 5v10" /><path d="M13 5v10" /></>}
          </svg>
        </button>
      </div>
      <div className="home-flow-diagram" aria-hidden="true">
        <div className="home-flow-connection"><i /><i /><i /></div>
        <div className="home-flow-node home-flow-source">
          <span className="home-flow-label">Source context</span>
          <div className="home-flow-rows">
            {SOURCE_WIDTHS.map((width, i) => <span key={i} className={i % 2 ? "home-flow-row is-noise" : "home-flow-row"} style={{ "--row-width": width + "%", "--row-delay": i * 0.11 + "s" }} />)}
          </div>
        </div>
        <div className="home-flow-engine">
          <div className="home-flow-core">
            <span className="home-flow-orbit" /><span className="home-flow-orbit home-flow-orbit-inner" />
            <Logo size={58} />
          </div>
          <span className="home-flow-label">Optimize</span>
        </div>
        <div className="home-flow-node home-flow-output">
          <span className="home-flow-label">Verified context</span>
          <div className="home-flow-rows">
            {OUTPUT_WIDTHS.map((width, i) => <span key={i} className="home-flow-row" style={{ "--row-width": width + "%", "--row-delay": i * 0.14 + "s" }} />)}
          </div>
          <span className="home-flow-verified"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8 3 3 7-7"/></svg> Evidence kept</span>
        </div>
      </div>
      <div className="home-flow-stages" aria-hidden="true">
        {["Rank", "Compress", "Verify"].map((stage, i) => <div key={stage} className="home-flow-stage" style={{ "--stage-offset": i * -2.4 + "s" }}><span className="home-flow-stage-indicator" />{stage}</div>)}
      </div>
    </figure>
  );
}

export function Home({ onNavigate }) {
  const toolItems = NAV_GROUPS.flatMap((g) => g.items);
  const [paused, setPaused] = useState(false);
  const homeRef = useRef(null);
  useEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add("home-revealed");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    homeRef.current?.querySelectorAll(".home-reveal").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={homeRef} className={`home-page flex flex-col gap-16 ${paused ? "home-motion-paused" : ""}`}>
      <section className="studio-hero home-hero grid lg:grid-cols-2 gap-8 items-center">
        <div className="home-hero-copy space-y-5">
          <Logo size={56} className="home-hero-logo" />
          <h1 className="studio-heading" aria-label="Make every token count.">
            <span className="home-heading-first" aria-hidden="true">Make every</span>
            <span className="home-heading-second" aria-hidden="true">token <span className="home-heading-words">
              {HERO_WORDS.map((word, i) => <span key={word} className="home-heading-word" style={{ "--word-delay": i * 3 + "s" }}>{word}</span>)}
            </span></span>
          </h1>
          <p className="text-lg text-mute leading-relaxed max-w-xl">Engineer context that matters. Rank multi-source evidence, enforce token budgets, and verify what survives — before it reaches your model.</p>
          <div className="home-actions flex flex-wrap gap-3">
            <button className="studio-primary home-action" onClick={() => onNavigate("studio")}>Launch Studio <span aria-hidden="true" className="home-action-arrow">↗</span></button>
            <button className="home-action home-action-secondary rounded-xl border border-line px-5 py-3 text-sm font-medium" onClick={() => onNavigate("pipeline")}>Run the Pipeline</button>
            <button className="home-action home-action-text text-sm px-3 text-mute" onClick={() => onNavigate("dashboard")}>View Dashboard</button>
          </div>
        </div>
        <ContextFlow paused={paused} onToggle={() => setPaused(value => !value)} />
      </section>

      <AdvancedCapabilities onNavigate={onNavigate} />

      {/* Highlights */}
      <section className="home-reveal grid grid-cols-3 gap-3 sm:gap-4 max-w-xl">
        {HIGHLIGHTS.map((h) => (
          <div
            key={h.label}
            className="home-card rounded-2xl bg-surface border border-line p-4 shadow-card dark:shadow-card-dark flex flex-col gap-1"
          >
            <span className="text-xl sm:text-2xl font-mono text-gauge tabular">{h.value}</span>
            <span className="text-[11px] text-mute leading-snug">{h.label}</span>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section className="home-reveal flex flex-col gap-5">
        <h2 className="text-[13px] tracking-[0.18em] text-mute uppercase font-medium">
          How the pipeline works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((step, i) => (
            <div
              key={step.label}
              className="home-card home-step rounded-2xl bg-surface border border-line p-4 shadow-card dark:shadow-card-dark flex flex-col gap-2"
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
      <section className="home-reveal flex flex-col gap-5">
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
                className="home-card home-tool text-left rounded-2xl bg-surface border border-line p-5 shadow-card dark:shadow-card-dark flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="home-tool-icon flex items-center justify-center w-9 h-9 rounded-xl bg-gauge/10 text-gauge">
                    <NavIcon type={item.icon} />
                  </span>
                  <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full ${badge.tone}`}>
                    {badge.text}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 text-[15px] font-medium text-ink mb-1">{item.label}<span className="home-tool-arrow" aria-hidden="true">↗</span></div>
                  <p className="text-[12.5px] text-mute leading-relaxed">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Why $0 */}
      <section className="home-reveal home-card rounded-2xl border border-line bg-surface p-6 shadow-card dark:shadow-card-dark flex flex-col gap-2 max-w-2xl">
        <h2 className="text-[13px] tracking-[0.18em] text-mute uppercase font-medium">
          Free-tier-first architecture
        </h2>
        <p className="text-[13px] text-mute leading-relaxed">
          Keyless lexical retrieval runs without a model API. Optional local neural models require operator configuration and validation.
          Extractive compression is pure computation — zero API calls. The LLM only gets involved
          when the free path genuinely isn't enough. Gemini and Groq's free tiers, MongoDB Atlas's
          free tier, and free hosting on Render and Vercel can support the demo. Provider availability and quotas vary; no paid plan is required for extractive optimization.
        </p>
      </section>
    </div>
  );
}
