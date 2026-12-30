import { useEffect, useState } from "react";
import { API_URL } from "../api/errorMessages.js";

const SLOW_THRESHOLD_MS = 1500;
const STARTUP_WINDOW_MS = 180_000;
const REQUEST_TIMEOUT_MS = 60_000;
const RETRY_DELAY_MS = 5000;
const SUCCESS_VISIBLE_MS = 5000;

export function ColdStartBanner({ apiUrl = API_URL }) {
  const [state, setState] = useState("checking");
  const [cycle, setCycle] = useState(0);
  const [hidden, setHidden] = useState(false);
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(apiUrl);

  useEffect(() => {
    let stopped = false;
    let showedStartup = cycle > 0;
    let controller;
    let requestTimer;
    let retryTimer;
    let successTimer;
    const deadline = Date.now() + (isLocal ? 20_000 : STARTUP_WINDOW_MS);

    function showStartup() {
      if (stopped) return;
      showedStartup = true;
      setState("waking");
    }

    const slowTimer = setTimeout(showStartup, SLOW_THRESHOLD_MS);

    async function check() {
      if (stopped) return;
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        clearTimeout(slowTimer);
        setState("unreachable");
        return;
      }

      controller = new AbortController();
      const signal = controller.signal;
      try {
        const timeout = new Promise((_, reject) => {
          requestTimer = setTimeout(() => {
            controller.abort();
            reject(new Error("Health check timed out"));
          }, Math.min(remaining, isLocal ? 8000 : REQUEST_TIMEOUT_MS));
        });
        const health = async () => {
          const response = await fetch(`${apiUrl.replace(/\/$/, "")}/api/health`, {
            signal, cache: "no-store",
          });
          if (!response.ok) throw new Error("Backend is not ready");
          const data = await response.json();
          if (data?.status !== "ok") throw new Error("Invalid health response");
        };
        await Promise.race([health(), timeout]);
        if (stopped) return;
        clearTimeout(slowTimer);
        // A healthy, fast initial backend never produces a loading or success toast.
        if (showedStartup) {
          setHidden(false);
          setState("ready");
          successTimer = setTimeout(() => setState("idle"), SUCCESS_VISIBLE_MS);
        } else {
          setState("idle");
        }
      } catch {
        if (stopped) return;
        showStartup();
        const remainingAfterAttempt = deadline - Date.now();
        if (remainingAfterAttempt <= 0) {
          clearTimeout(slowTimer);
          setState("unreachable");
        } else {
          retryTimer = setTimeout(check, Math.min(RETRY_DELAY_MS, remainingAfterAttempt));
        }
      } finally {
        clearTimeout(requestTimer);
      }
    }

    // Defer initial fetch so React StrictMode's setup/cleanup doesn't send
    // two cold-start requests. Check only while starting, never keep alive.
    const kickoff = setTimeout(check, 0);
    return () => {
      stopped = true;
      controller?.abort();
      clearTimeout(kickoff);
      clearTimeout(slowTimer);
      clearTimeout(requestTimer);
      clearTimeout(retryTimer);
      clearTimeout(successTimer);
    };
  }, [apiUrl, cycle, isLocal]);

  if (state === "checking" || state === "idle" || hidden) return null;

  const waking = state === "waking";
  const ready = state === "ready";
  const title = waking ? "Starting the backend" : ready ? "Backend is ready" : "Backend not responding";
  const message = waking
    ? isLocal
      ? "Waiting for the local API to respond. You can continue browsing."
      : "Our backend runs on Render’s free tier and may sleep when idle. Please allow a minute or a few minutes for it to wake up. We’ll connect automatically."
    : ready
      ? "You're connected. You can now run backend-powered tools."
      : isLocal
        ? "Check that the server is running locally, then retry the health check."
        : "The server hasn’t responded within three minutes. You can retry without refreshing the page.";

  return (
    <aside className={`backend-popup backend-popup-${state}`} aria-label="Backend connection notification">
      <div className="backend-popup-content" role="status" aria-live="polite" aria-atomic="true">
        <span className="backend-popup-icon" aria-hidden="true">
          {waking ? <span className="backend-spinner" /> : ready
            ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6" /></svg>
            : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v5m0 3h.01" /></svg>}
        </span>
        <div className="backend-popup-copy">
          <h2>{title}</h2>
          <p>{message}</p>
          {waking && <span className="backend-popup-detail">Checking backend health automatically…</span>}
        </div>
      </div>
      <button type="button" className="backend-popup-close" aria-label="Dismiss backend notification" onClick={() => setHidden(true)}>×</button>
      {waking && <div className="backend-popup-progress" aria-hidden="true"><i /></div>}
      {state === "unreachable" && <button className="backend-popup-retry" type="button" onClick={() => {
        setHidden(false);
        setState("checking");
        setCycle(n => n + 1);
      }}>Retry connection</button>}
    </aside>
  );
}
