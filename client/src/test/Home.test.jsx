import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { Home } from "../components/Home.jsx";

describe("Home", () => {
  it("'Run the Pipeline' navigates to the pipeline tab", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Home onNavigate={onNavigate} />);

    await user.click(screen.getByRole("button", { name: /run the pipeline/i }));
    expect(onNavigate).toHaveBeenCalledWith("pipeline");
  });

  it("'View Dashboard' navigates to the dashboard tab", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Home onNavigate={onNavigate} />);

    await user.click(screen.getByRole("button", { name: /view dashboard/i }));
    expect(onNavigate).toHaveBeenCalledWith("dashboard");
  });

  it("clicking a tool card navigates to that tool", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Home onNavigate={onNavigate} />);

    await user.click(screen.getByRole("button", { name: /compressor/i }));
    expect(onNavigate).toHaveBeenCalledWith("compress");
  });

  it("renders every tool from the shared config as a card", () => {
    render(<Home onNavigate={vi.fn()} />);
    ["Token Engine", "Context Selector", "Compressor", "Summarizer", "Evaluator", "Dashboard"].forEach((label) => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
  });

  it("exposes a stable heading and lets users stop and restart decorative motion", async () => {
    const user = userEvent.setup();
    const { container } = render(<Home onNavigate={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Make every token count." })).toBeInTheDocument();
    expect(container.querySelectorAll(".home-heading-word")).toHaveLength(5);
    await user.click(screen.getByRole("button", { name: "Pause homepage animations" }));
    expect(container.querySelector(".home-page")).toHaveClass("home-motion-paused");
    expect(screen.getByRole("button", { name: "Play homepage animations" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Play homepage animations" }));
    expect(container.querySelector(".home-page")).not.toHaveClass("home-motion-paused");
  });

  it("showcases the advanced capabilities below the hero and labels neural ranking as unavailable live", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const { container } = render(<Home onNavigate={onNavigate} />);
    const section = screen.getByRole("region", { name: "Advanced capabilities" });
    expect(container.querySelector(".home-hero").nextElementSibling).toBe(section);
    expect(section.querySelectorAll("article")).toHaveLength(9);
    expect(screen.getAllByText("Optional · not live")[0]).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read model architecture" })).toHaveAttribute("href", expect.stringContaining("PHASES_18_20.md"));
    await user.click(screen.getByRole("button", { name: "Explore adaptive routing" }));
    expect(onNavigate).toHaveBeenLastCalledWith("studio");
    await user.click(screen.getByRole("button", { name: "Explore benchmarks" }));
    expect(onNavigate).toHaveBeenLastCalledWith("benchmarks");
  });

  it("renders no 'Phase' wording", () => {
    render(<Home onNavigate={vi.fn()} />);
    expect(screen.queryByText(/phase/i)).not.toBeInTheDocument();
  });
});
