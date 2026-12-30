import { createContext, useContext, useEffect, useState } from "react";

const ApiKeyContext = createContext(null);
const PROVIDERS = ["gemini", "groq"];
export const KEY_STORAGE_PREFIX = "context-studio-byok:";
const keyName = provider => KEY_STORAGE_PREFIX + provider;
const preference = KEY_STORAGE_PREFIX + "provider";
function read(name) { try { return window.localStorage.getItem(name) || ""; } catch { return ""; } }
function validKey(value) { return typeof value === "string" && value.trim().length > 0 && value.length <= 512 && !/[\r\n]/.test(value); }
function readKey(p) { const value = read(keyName(p)); return validKey(value) ? value.trim() : ""; }
function initialKeys() { return Object.fromEntries(PROVIDERS.map(p => [p, { value: readKey(p), remembered: Boolean(readKey(p)) }])); }

export function ApiKeyProvider({ children }) {
  const [keys, setKeys] = useState(initialKeys);
  const [provider, selectProvider] = useState(() => {
    const stored = read(preference);
    return PROVIDERS.includes(stored) ? stored : "gemini";
  });
  function setProvider(p) {
    if (!PROVIDERS.includes(p)) return;
    selectProvider(p);
    try { window.localStorage.setItem(preference, p); } catch { /* preference only */ }
  }
  // A key only becomes active after explicit Save; no writes while typing.
  function saveKey(p, value, remember) {
    if (!PROVIDERS.includes(p) || !validKey(value)) return { ok: false, message: "Enter a valid non-empty key (up to 512 characters)." };
    const clean = value.trim();
    try {
      if (remember) window.localStorage.setItem(keyName(p), clean);
      else window.localStorage.removeItem(keyName(p));
    } catch {
      return { ok: false, message: "Browser storage is unavailable. No change was applied; check your browser settings." };
    }
    setKeys(current => ({ ...current, [p]: { value: clean, remembered: Boolean(remember) } }));
    return { ok: true, message: remember ? "Saved on this browser (not yet provider-verified)." : "Key active until this page is refreshed." };
  }
  function clearKey(p) {
    if (!PROVIDERS.includes(p)) return { ok: false, message: "Unknown provider." };
    try { window.localStorage.removeItem(keyName(p)); }
    catch { return { ok: false, message: "Could not remove the saved key. Clear this site's browser data manually." }; }
    setKeys(current => ({ ...current, [p]: { value: "", remembered: false } }));
    return { ok: true, message: "Key removed from this browser." };
  }
  useEffect(() => {
    function sync(event) {
      if (event.key === preference && PROVIDERS.includes(event.newValue)) selectProvider(event.newValue);
      for (const p of PROVIDERS) if (event.key === keyName(p) || event.key === null) {
        const value = readKey(p);
        setKeys(current => ({ ...current, [p]: { value, remembered: Boolean(value) } }));
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const {value:apiKey, remembered} = keys[provider];
  return <ApiKeyContext.Provider value={{ apiKey, provider, setProvider, hasKey: Boolean(apiKey), remembered, saveKey, clearKey, configuredProviders: PROVIDERS.filter(p => keys[p].value) }}>{children}</ApiKeyContext.Provider>;
}

export function useApiKey() {
  const ctx = useContext(ApiKeyContext);
  if (!ctx) throw new Error("useApiKey must be used within an ApiKeyProvider");
  return ctx;
}
