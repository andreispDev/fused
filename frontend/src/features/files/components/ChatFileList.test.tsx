import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FileInfo } from "../../../shared/types/api";
import { ChatFileList } from "./ChatFileList";

const chatFiles = vi.hoisted(() => ({
  files: [] as FileInfo[],
  remove: vi.fn(),
  removeAll: vi.fn(),
}));
vi.mock("../hooks/useChatFiles", () => ({ useChatFiles: () => chatFiles }));

function file(id: string, status: FileInfo["status"]): FileInfo {
  return {
    id,
    original_name: `${id}.pdf`,
    mime: "application/pdf",
    size_bytes: 1,
    page_count: 2,
    chunk_count: 3,
    status,
    error_msg: status === "error" ? "No text." : null,
    created_at: "",
  };
}

function setup(files: FileInfo[], uploadingNames: string[] = []) {
  chatFiles.files = files;
  const onFileJob = vi.fn();
  render(<ChatFileList uploadingNames={uploadingNames} onFileJob={onFileJob} disabled={false} />);
  return { onFileJob };
}

describe("ChatFileList", () => {
  it("shows each file's status and a count for the whole chat", () => {
    setup([file("a", "ready"), file("b", "uploaded"), file("c", "error")], ["d.txt"]);

    expect(
      screen.getByText("4 files · 1 ready · 2 still reading · 1 couldn't be read"),
    ).toBeVisible();
    expect(screen.getByText("Waiting…")).toBeVisible();
    expect(screen.getByText("Uploading…")).toBeVisible();
    expect(screen.getByText("No text.")).toBeVisible();
  });

  it("runs a job on one ready file from its menu", async () => {
    const { onFileJob } = setup([file("a", "ready"), file("b", "ready")]);

    fireEvent.pointerDown(screen.getByRole("button", { name: "Options for b.pdf" }), {
      button: 0,
      ctrlKey: false,
    });
    await act(async () => {});
    fireEvent.click(screen.getByRole("menuitem", { name: "Summarize" }));

    expect(onFileJob).toHaveBeenCalledWith('Summarize "b.pdf"', "b");
  });

  it("asks before removing every file", () => {
    setup([file("a", "ready"), file("b", "ready")]);

    fireEvent.click(screen.getByRole("button", { name: "Remove all" }));
    expect(chatFiles.removeAll).not.toHaveBeenCalled();
    fireEvent.click(dialogButton("Remove all"));

    expect(chatFiles.removeAll).toHaveBeenCalledOnce();
  });

  it("is just the file, with a remove button, when there is one", () => {
    setup([file("a", "ready")]);

    fireEvent.click(screen.getByRole("button", { name: "Remove a.pdf" }));

    expect(chatFiles.remove).toHaveBeenCalledWith("a");
    expect(screen.queryByText(/files ·/)).not.toBeInTheDocument();
  });
});

function dialogButton(name: string) {
  const dialog = screen.getByRole("dialog");
  const button = [...dialog.querySelectorAll("button")].find((b) => b.textContent === name);
  if (!button) throw new Error(`No ${name} button in the dialog`);
  return button;
}
