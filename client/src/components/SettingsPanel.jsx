import { useEffect, useRef, useState } from "react";
import { useApiKey } from "../context/ApiKeyContext.jsx";

function ApiKeyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
      <path d="M15.5 3a5.5 5.5 0 0 0-4.78 8.23L3 19v2h4v-3h3v-3l3.27-3.27A5.5 5.5 0 1 0 15.5 3Z" />
      <circle cx="16" cy="8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function KeyPanel({ inline = false }) {
  const { provider, setProvider, configuredProviders } = useApiKey();
  return (
    <div className={`${inline ? "w-full max-w-md" : "w-[min(22rem,calc(100vw-2rem))]"} rounded-xl border border-line bg-surface p-4 shadow-card dark:shadow-card-dark flex flex-col gap-3`}>
      <div>
        <h3 className="font-semibold text-sm text-ink">Your AI provider</h3>
        <p className="text-xs text-mute leading-relaxed mt-1">Use your own API quota for LLM features. Core context optimization stays keyless.</p>
      </div>
      <div className="flex gap-1 rounded-lg border border-line p-1">
        {["gemini", "groq"].map(p => <button key={p} type="button" onClick={() => setProvider(p)} aria-pressed={provider === p}
          className={`flex-1 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${provider === p ? "bg-gauge/15 text-gauge" : "text-mute hover:text-ink"}`}>
          {p === "gemini" ? "Gemini" : "Groq"}{configuredProviders.includes(p) && <span className="ml-1.5 text-safe" aria-label="key configured">●</span>}
        </button>)}
      </div>
      <KeyEditor key={provider} />
      <p className="text-[11px] text-mute leading-relaxed">Get an API key from <a className="text-gauge underline" href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer">Google AI Studio</a> or <a className="text-gauge underline" href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Groq Console</a>. Provider limits and billing depend on your account.</p>
    </div>
  );
}

function KeyEditor() {
  const { provider, apiKey, remembered, hasKey, saveKey, clearKey } = useApiKey();
  const [draft, setDraft] = useState("");
  const [remember, setRemember] = useState(remembered || !hasKey);
  const [notice, setNotice] = useState(null);
  function save(e) {
    e.preventDefault();
    const result = saveKey(provider, draft || apiKey, remember);
    setNotice(result);
    if (result.ok) setDraft("");
  }
  return <form onSubmit={save} className="flex flex-col gap-3">
    {hasKey && <p className="text-xs text-safe" role="status">{remembered ? "Key saved on this browser" : "Key active for this page"} · not provider-verified</p>}
    <label className="text-xs font-medium text-ink">Provider API key
      <input type="password" aria-label="Provider API key" maxLength={512} value={draft} onChange={e => {setDraft(e.target.value);setNotice(null);}}
        placeholder={hasKey ? "Enter a replacement key" : provider === "gemini" ? "AIza..." : "gsk_..."} autoComplete="off" spellCheck={false}
        className="mt-1.5 w-full rounded-lg bg-void border border-line px-3 py-2 text-[13px] font-mono text-ink focus:outline-none focus:ring-1 focus:ring-gauge/60" />
    </label>
    <label className="flex items-center gap-2 text-xs text-ink"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)} />Remember on this browser</label>
    <p className="text-[11px] text-mute leading-relaxed">Remembering stores the key in this site's local storage, readable by scripts on this origin. Only use on a trusted device. Requests send the key and input over HTTPS to our backend and selected provider; the app does not persist keys server-side.</p>
    <div className="flex items-center gap-3">
      <button type="submit" disabled={!draft.trim() && !hasKey} className="studio-primary flex-1">Save key</button>
      {hasKey && <button type="button" onClick={()=>{const result=clearKey(provider);setNotice(result);if(result.ok)setDraft("");}} className="text-xs text-mute hover:text-danger">Clear key</button>}
    </div>
    {notice && <p role="status" className={`text-xs ${notice.ok ? "text-safe" : "text-danger"}`}>{notice.message}</p>}
  </form>;
}

/**
 * Shared open/close logic: closes on outside click and on Escape. Without
 * this, a dropdown that opens over other interactive elements (e.g. the
 * sidebar variant opens upward, over the nav items above it) can only be
 * dismissed by re-clicking its own trigger — meaning a click intended for
 * whatever's now underneath it hits the panel instead, which looks exactly
 * like "that button doesn't work."
 */
function useDismissableOpen() {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return { open, setOpen, wrapperRef };
}

export function SettingsPanel({ compact = false }) {
  const { hasKey } = useApiKey();
  const { open, setOpen, wrapperRef } = useDismissableOpen();

  if (compact) {
    return (
      <div className="relative" ref={wrapperRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Settings"
          title="AI provider and API keys"
          aria-expanded={open}
          className={`p-2 rounded-full border transition-colors ${
            hasKey ? "border-safe/50 text-safe bg-safe/10" : "border-line text-mute hover:text-ink"
          }`}
        >
          <ApiKeyIcon />
        </button>
        {open && (
          <div className="fixed left-4 right-4 top-24 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 z-30">
            <KeyPanel />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        title="AI provider and API keys"
        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
          hasKey ? "text-safe bg-safe/10" : "text-ink/75 hover:bg-line/50 hover:text-ink"
        }`}
      >
        <ApiKeyIcon />
        {hasKey ? "Using your key" : "Settings"}
      </button>
      {open && (
        <div className="absolute left-0 bottom-full mb-2 z-30">
          <KeyPanel />
        </div>
      )}
    </div>
  );
}
