import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FileInfo } from "../../../shared/types/api";
import { QuickActions } from "./QuickActions";

const activeFile = vi.hoisted(() => ({ current: null as Partial<FileInfo> | null }));
vi.mock("../hooks/useActiveFile", () => ({
  useActiveFile: () => ({ file: activeFile.current, remove: vi.fn(), isRemoving: false }),
}));

function setup(status: FileInfo["status"] | null) {
  activeFile.current = status ? { id: "f1", status } : null;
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

  it("is hidden until the file is ready", () => {
    setup("indexing");
    expect(screen.queryByRole("group", { name: "File actions" })).not.toBeInTheDocument();
  });
});
