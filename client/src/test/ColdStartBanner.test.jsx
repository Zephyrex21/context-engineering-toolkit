import { StrictMode } from "react";
import App from "../App.jsx";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ColdStartBanner } from "../components/ColdStartBanner.jsx";

const URL = "https://backend.example";
const healthy = () => ({ ok: true, json: async () => ({ status: "ok" }) });
const advance = async ms => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };

describe("Backend startup notification", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("checks health silently and never shows anything for a fast healthy server", async () => {
    fetch.mockResolvedValue(healthy());
    render(<ColdStartBanner apiUrl={URL} />);
    await advance(2000);
    expect(fetch).toHaveBeenCalledWith(URL + "/api/health", expect.objectContaining({ cache: "no-store" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    await advance(180000);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("shows a startup popup for a slow request, replaces it with success, then disappears", async () => {
    let resolve;
    fetch.mockReturnValue(new Promise(r => { resolve = r; }));
    render(<ColdStartBanner apiUrl={URL} />);
    await advance(1499);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    await advance(1);
    expect(screen.getByText("Starting the backend")).toBeInTheDocument();
    expect(screen.getByText(/Render’s free tier/)).toBeInTheDocument();
    await act(async () => { resolve(healthy()); });
    expect(screen.queryByText("Starting the backend")).not.toBeInTheDocument();
    expect(screen.getByText("Backend is ready")).toBeInTheDocument();
    await advance(5000);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("does not mistake a proxy or invalid health response for success; retries automatically", async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ status: "starting" }) })
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(healthy());
    render(<ColdStartBanner apiUrl={URL} />);
    await advance(0);
    expect(screen.getByText("Starting the backend")).toBeInTheDocument();
    await advance(5000);
    expect(screen.queryByText("Backend is ready")).not.toBeInTheDocument();
    await advance(5000);
    expect(screen.getByText("Backend is ready")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("bounds retry attempts and supports an in-place manual retry after outage", async () => {
    fetch.mockRejectedValue(new Error("offline"));
    render(<ColdStartBanner apiUrl={URL} />);
    await advance(180000);
    expect(screen.getByText("Backend not responding")).toBeInTheDocument();
    const calls = fetch.mock.calls.length;
    await advance(60000);
    expect(fetch).toHaveBeenCalledTimes(calls);
    fetch.mockResolvedValue(healthy());
    fireEvent.click(screen.getByRole("button", { name: "Retry connection" }));
    await advance(1);
    expect(screen.getByText("Backend is ready")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(calls + 1);
  });

  it("times out a hung request and retries; aborts active requests on unmount", async () => {
    fetch.mockReturnValue(new Promise(() => {}));
    const { unmount } = render(<ColdStartBanner apiUrl={URL} />);
    await advance(1);
    const first = fetch.mock.calls[0][1].signal;
    await advance(60000);
    expect(first.aborted).toBe(true);
    await advance(5000);
    expect(fetch).toHaveBeenCalledTimes(2);
    const second = fetch.mock.calls[1][1].signal;
    unmount();
    expect(second.aborted).toBe(true);
    await advance(180000);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("checks on homepage entry only once across StrictMode and workspace navigation", async () => {
    window.history.replaceState(null, "", "/");
    fetch.mockResolvedValue(healthy());
    render(<StrictMode><App /></StrictMode>);
    await advance(1);
    const healthCalls = () => fetch.mock.calls.filter(([url]) => String(url).endsWith("/api/health")).length;
    expect(healthCalls()).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Launch Studio" }));
    await advance(2000);
    expect(healthCalls()).toBe(1);
    expect(screen.queryByText("Starting the backend")).not.toBeInTheDocument();
    window.history.replaceState(null, "", "/");
  });

  it("continues checking when dismissed and still confirms recovery", async () => {
    fetch.mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce(healthy());
    render(<ColdStartBanner apiUrl={URL} />);
    await advance(0);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss backend notification" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    await advance(5000);
    expect(screen.getByText("Backend is ready")).toBeInTheDocument();
  });
});
