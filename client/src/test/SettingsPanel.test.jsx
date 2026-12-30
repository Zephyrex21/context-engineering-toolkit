import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { ApiKeyProvider } from "../context/ApiKeyContext.jsx";
import { SettingsPanel } from "../components/SettingsPanel.jsx";

function renderPanel(props) {
  return render(
    <ApiKeyProvider>
      <SettingsPanel {...props} />
    </ApiKeyProvider>
  );
}

describe("SettingsPanel", () => {
  it("opens the key panel when clicked", async () => {
    const user = userEvent.setup();
    renderPanel();

    expect(screen.queryByPlaceholderText(/AIza/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /settings/i }));
    expect(screen.getByPlaceholderText(/AIza/)).toBeInTheDocument();
  });

  it("saving a key updates the trigger and persists only on explicit save", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: /settings/i }));
    const input = screen.getByPlaceholderText(/AIza/);
    await user.type(input, "test-key-123");
    expect(window.localStorage.getItem("context-studio-byok:gemini")).toBeNull();
    await user.click(screen.getByRole("button", {name:"Save key"}));
    expect(window.localStorage.getItem("context-studio-byok:gemini")).toBe("test-key-123");

    expect(screen.getByText(/using your key/i)).toBeInTheDocument();
  });

  it("switching provider changes the placeholder", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: /settings/i }));
    expect(screen.getByPlaceholderText(/AIza/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Groq" }));
    expect(screen.getByPlaceholderText(/gsk_/)).toBeInTheDocument();
  });

  it("clear key button empties the field and reverts trigger label", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: /settings/i }));
    await user.type(screen.getByPlaceholderText(/AIza/), "test-key");
    await user.click(screen.getByRole("button", {name:"Save key"}));
    expect(screen.getByText(/using your key/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear key/i }));
    expect(screen.getByPlaceholderText(/AIza/)).toHaveValue("");
  });

  it("restores separate provider keys after refresh and removes only selected key", async () => {
    const user = userEvent.setup();
    let view = renderPanel();
    await user.click(screen.getByRole("button", {name:"Settings"}));
    await user.type(screen.getByLabelText("Provider API key"), "dummy-gemini");
    await user.click(screen.getByRole("button", {name:"Save key"}));
    await user.click(screen.getByRole("button", {name:"Groq"}));
    expect(screen.getByLabelText("Provider API key")).toHaveValue("");
    await user.type(screen.getByLabelText("Provider API key"), "dummy-groq");
    await user.click(screen.getByRole("button", {name:"Save key"}));
    view.unmount();
    view=renderPanel();
    await user.click(screen.getByRole("button", {name:/using your key/i}));
    expect(screen.getByRole("button", {name:/Groq/})).toHaveAttribute("aria-pressed","true");
    expect(screen.getByLabelText("Provider API key")).toHaveValue("");
    await user.click(screen.getByRole("button", {name:"Clear key"}));
    expect(localStorage.getItem("context-studio-byok:groq")).toBeNull();
    expect(localStorage.getItem("context-studio-byok:gemini")).toBe("dummy-gemini");
  });

  it("supports page-only credentials without writing the key to browser storage", async () => {
    const user=userEvent.setup(); const view=renderPanel();
    await user.click(screen.getByRole("button", {name:"Settings"}));
    await user.type(screen.getByLabelText("Provider API key"),"dummy-session");
    await user.click(screen.getByRole("checkbox", {name:"Remember on this browser"}));
    await user.click(screen.getByRole("button", {name:"Save key"}));
    expect(screen.getByText(/Key active for this page/)).toBeInTheDocument();
    expect(localStorage.getItem("context-studio-byok:gemini")).toBeNull();
    view.unmount();renderPanel();
    expect(screen.getByRole("button", {name:"Settings"})).toBeInTheDocument();
  });

  it("compact variant renders an icon-only trigger", () => {
    renderPanel({ compact: true });
    expect(screen.getByRole("button", { name: /settings/i })).toBeInTheDocument();
  });

  it("closes when clicking outside the panel", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <ApiKeyProvider>
          <SettingsPanel />
        </ApiKeyProvider>
        <button>outside element</button>
      </div>
    );

    await user.click(screen.getByRole("button", { name: /settings/i }));
    expect(screen.getByPlaceholderText(/AIza/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /outside element/i }));
    expect(screen.queryByPlaceholderText(/AIza/)).not.toBeInTheDocument();
  });

  it("closes when Escape is pressed", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: /settings/i }));
    expect(screen.getByPlaceholderText(/AIza/)).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByPlaceholderText(/AIza/)).not.toBeInTheDocument();
  });

  it("does not close when clicking inside the panel (e.g. typing)", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: /settings/i }));
    await user.click(screen.getByPlaceholderText(/AIza/));
    expect(screen.getByPlaceholderText(/AIza/)).toBeInTheDocument();
  });
});
