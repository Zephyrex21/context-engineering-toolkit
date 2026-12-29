import { useState, useEffect, lazy, Suspense } from "react";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { ApiKeyProvider } from "./context/ApiKeyContext.jsx";
import { AmbientBackground } from "./components/AmbientBackground.jsx";
import { ColdStartBanner } from "./components/ColdStartBanner.jsx";

import { ThemeToggle } from "./components/ThemeToggle.jsx";
import { Home } from "./components/Home.jsx";

import { ALL_TABS } from "./tabsConfig.js";

const PipelineVisualizer = lazy(() => import("./components/PipelineVisualizer.jsx").then(m => ({ default: m.PipelineVisualizer })));
const Dashboard = lazy(() => import("./components/Dashboard.jsx").then(m => ({ default: m.Dashboard })));
const TokenCounter = lazy(() => import("./components/TokenCounter.jsx").then(m => ({ default: m.TokenCounter })));
const ContextSelector = lazy(() => import("./components/ContextSelector.jsx").then(m => ({ default: m.ContextSelector })));
const Compressor = lazy(() => import("./components/Compressor.jsx").then(m => ({ default: m.Compressor })));
const Summarizer = lazy(() => import("./components/Summarizer.jsx").then(m => ({ default: m.Summarizer })));
const Evaluator = lazy(() => import("./components/Evaluator.jsx").then(m => ({ default: m.Evaluator })));
import { Sidebar } from "./components/Sidebar.jsx";
import { MobileNav } from "./components/MobileNav.jsx";
import Benchmarks from "./components/Benchmarks.jsx";
import Studio from "./components/Studio.jsx";
const PANELS = {
  studio: Studio,
  benchmarks: Benchmarks,
  pipeline: PipelineVisualizer,
  dashboard: Dashboard,
  tokens: TokenCounter,
  context: ContextSelector,
  compress: Compressor,
  summarize: Summarizer,
  evaluate: Evaluator,
};

function AppShell() {
  const readTab = () => { const value = window.location.hash.slice(1); return ALL_TABS.some(t=>t.id===value) ? value : "home"; };
  const [tab, setTab] = useState(readTab);
  useEffect(()=>{const listener=()=>setTab(readTab());window.addEventListener("hashchange",listener);return()=>window.removeEventListener("hashchange",listener);},[]);
  const navigate = value => {setTab(value);window.location.hash=value;};
  const active = ALL_TABS.find((t) => t.id === tab);
  const ActivePanel = PANELS[tab];
  const isHome = tab === "home";

  return (
    <div className="min-h-screen bg-void text-ink flex">
      <a href="#main-content" onClick={e=>{e.preventDefault();document.getElementById("main-content")?.focus();}} className="skip-link">Skip to main content</a>
      <AmbientBackground />
      {!isHome && <Sidebar activeTab={tab} onSelect={navigate} />}

      <div className="flex-1 min-w-0 flex flex-col">
        {isHome ? <header className="studio-nav"><button onClick={()=>navigate("home")} className="font-semibold text-ink">Context Intelligence Studio</button><div className="flex gap-3 items-center"><ThemeToggle compact/><a href="https://github.com/Zephyrex21/context-engineering-toolkit" className="text-sm text-mute">GitHub</a><button className="studio-primary" onClick={()=>navigate("studio")}>Open Studio</button></div></header> : <MobileNav activeTab={tab} onSelect={navigate} />}

        <div className="max-w-7xl w-full mx-auto px-6 py-10 lg:py-12 flex-1">
          {!isHome && tab !== "benchmarks" && <ColdStartBanner />}

          {!isHome && (
            <header className="mb-8">
              <div className="flex items-center gap-2 mb-2">
                <span className="h-1.5 w-1.5 rounded-full bg-gauge" />
                <span className="text-[11px] tracking-[0.18em] text-mute uppercase">
                  {active?.requiresLLM === false && "Runs locally · no LLM needed"}
                  {active?.requiresLLM === true && "Needs an LLM key"}
                  {active?.requiresLLM === "partial" && "LLM used when configured"}
                </span>
              </div>
              <h1 className="text-2xl sm:text-[28px] font-semibold text-ink tracking-tight">
                {active?.label}
              </h1>
              <p className="mt-1.5 text-[14px] text-mute max-w-xl">{active?.description}</p>
            </header>
          )}

          <main id="main-content" tabIndex={-1}>
            {isHome ? <Home onNavigate={navigate} /> : ActivePanel && <Suspense fallback={<div className="min-h-[80vh] text-sm text-mute" role="status">Loading workspace…</div>}><ActivePanel /></Suspense>}
          </main>

          <footer className="mt-14 pt-6 border-t border-line">
            <p className="text-[11px] text-mute">
              Pipeline, Summarizer, and Evaluator use an LLM when configured (free tier — see
              README) or your own key (Settings). Token Engine, Context Selector, and Compressor
              run entirely locally, no LLM required.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ApiKeyProvider>
        <AppShell />
      </ApiKeyProvider>
    </ThemeProvider>
  );
}
