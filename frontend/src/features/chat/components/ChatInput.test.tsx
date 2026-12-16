import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useChatDraft } from "../draftStore";
import { ChatInput } from "./ChatInput";

const grammar = vi.hoisted(() => ({
  current: null as { enabled: boolean; check_mode: string } | null,
}));
vi.mock("../../settings", () => ({ useGrammarSettings: () => grammar.current }));

function setup(isStreaming = false) {
  const onSend = vi.fn();
  const onStop = vi.fn();
  render(<ChatInput isStreaming={isStreaming} onSend={onSend} onStop={onStop} />);
  return { onSend, onStop, box: screen.getByRole("textbox", { name: "Message" }) };
}

describe("ChatInput", () => {
  beforeEach(() => {
    useChatDraft.setState({ draft: "", checkRequest: null });
    grammar.current = null;
  });

  it("sends the trimmed text on Enter and clears the box", () => {
    const { onSend, box } = setup();

    fireEvent.change(box, { target: { value: "  What is an API?  " } });
    fireEvent.keyDown(box, { key: "Enter" });

    expect(onSend).toHaveBeenCalledWith("What is an API?");
    expect(box).toHaveValue("");
  });

  it("does not send on Shift+Enter", () => {
    const { onSend, box } = setup();

    fireEvent.change(box, { target: { value: "line one" } });
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });

    expect(onSend).not.toHaveBeenCalled();
  });

  it("does not send an empty message", () => {
    const { onSend, box } = setup();

    fireEvent.keyDown(box, { key: "Enter" });

    expect(onSend).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });

  it("shows Stop while streaming, and Esc stops too", () => {
    const { onStop, box } = setup(true);

    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    fireEvent.keyDown(box, { key: "Escape" });

    expect(onStop).toHaveBeenCalledTimes(2);
  });

  it("Before sending: the first Enter asks for a grammar check, the second sends", () => {
    grammar.current = { enabled: true, check_mode: "before_send" };
    const { onSend, box } = setup();
    fireEvent.change(box, { target: { value: "she go home" } });

    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSend).not.toHaveBeenCalled();
    expect(useChatDraft.getState().checkRequest).toBe("she go home");
    expect(screen.getByRole("status")).toHaveTextContent("press Enter again to send");

    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSend).toHaveBeenCalledWith("she go home");
  });
});
