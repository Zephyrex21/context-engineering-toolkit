import { useState } from "react";
import { useApiKey } from "../context/ApiKeyContext.jsx";
import { DocumentSummarizer } from "./DocumentSummarizer.jsx";
import { ChatCompressor } from "./ChatCompressor.jsx";
import { NoLLMConfigured } from "./NoLLMConfigured.jsx";

export function Summarizer() {
  const { apiKey, provider: userProvider, hasKey } = useApiKey();
  const [mode, setMode] = useState("document");
  if (!hasKey) return <NoLLMConfigured />;
  const activeProvider = userProvider;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-xl border border-line p-1 bg-surface w-fit">
          {[
            { id: "document", label: "Document" },
            { id: "chat", label: "Chat History" },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`px-3 py-1.5 rounded text-[13px] font-medium transition-colors ${
                mode === m.id ? "bg-gauge/20 text-gauge" : "text-mute hover:text-ink/70"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono text-mute">
          engine: {activeProvider} {hasKey && "(your key)"}
        </span>
      </div>

      {mode === "document" ? (
        <DocumentSummarizer apiKey={apiKey} provider={apiKey ? userProvider : undefined} />
      ) : (
        <ChatCompressor apiKey={apiKey} provider={apiKey ? userProvider : undefined} />
      )}
    </div>
  );
}
