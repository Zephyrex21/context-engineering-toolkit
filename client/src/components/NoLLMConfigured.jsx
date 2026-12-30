import { KeyPanel } from "./SettingsPanel.jsx";
export function NoLLMConfigured() {
  return <section className="flex flex-col gap-4">
    <div className="rounded-xl border border-gauge/40 bg-gauge/5 p-5">
      <h2 className="font-semibold text-ink">No LLM configured</h2>
      <p className="text-sm text-mute mt-2">This feature requires your Gemini or Groq API key. Configure it below; keyless context tools remain available.</p>
    </div>
    <KeyPanel inline />
  </section>;
}
