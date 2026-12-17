import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FileInfo } from "../../../shared/types/api";
import { QuickActions } from "./QuickActions";

const chatFiles = vi.hoisted(() => ({ current: [] as Partial<FileInfo>[] }));
vi.mock("../hooks/useChatFiles", () => ({
  useChatFiles: () => ({ files: chatFiles.current, remove: vi.fn(), removeAll: vi.fn() }),
}));

function setup(...statuses: FileInfo["status"][]) {
  chatFiles.current = statuses.map((status, index) => ({ id: `f${index}`, status }));
  const onSend = vi.fn();
  const onAsk = vi.fn();
  render(<QuickActions onSend={onSend} onAsk={onAsk} disabled={false} />);
  return { onSend, onAsk };
}

describe("QuickActions", () => {
  it("sends the request for the button that was clicked", () => {
    const { onSend, onAsk } = setup("ready");

    fireEvent.click(screen.getByRole("button", { name: "Summarize" }));
    fireEvent.click(screen.getByRole("button", { name: "Extract tables" }));
    fireEvent.click(screen.getByRole("button", { name: "Ask a question" }));

    expect(onSend.mock.calls).toEqual([
      ["Summarize this document"],
      ["Extract the tables from this document"],
    ]);
    expect(onAsk).toHaveBeenCalledOnce();
  });

  it("works on all the files when the chat has several", () => {
    const { onSend } = setup("ready", "indexing");

    fireEvent.click(screen.getByRole("button", { name: "Key points" }));

    expect(onSend).toHaveBeenCalledWith("List the key points of all the documents");
  });

  it("is hidden until the file is ready", () => {
    setup("indexing");
    expect(screen.queryByRole("group", { name: "File actions" })).not.toBeInTheDocument();
  });
});
