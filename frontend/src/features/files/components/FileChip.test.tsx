import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FileInfo } from "../../../shared/types/api";
import { FileChip } from "./FileChip";

function file(changes: Partial<FileInfo>): FileInfo {
  return {
    id: "f1",
    original_name: "cells.pdf",
    mime: "application/pdf",
    size_bytes: 1000,
    page_count: 0,
    chunk_count: 0,
    status: "parsing",
    error_msg: null,
    created_at: "2026-12-16T00:00:00Z",
    ...changes,
  };
}

describe("FileChip", () => {
  it("shows the upload in progress", () => {
    render(<FileChip name="cells.pdf" file={null} />);
    expect(screen.getByRole("status")).toHaveTextContent("Uploading…");
  });

  it("shows pages and chunks when ready", () => {
    render(
      <FileChip
        name="cells.pdf"
        file={file({ status: "ready", page_count: 30, chunk_count: 1 })}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("30 pages · 1 chunk");
  });

  it("shows the error message", () => {
    const failed = file({
      status: "error",
      error_msg: "This PDF has no selectable text (scanned?)",
    });
    render(<FileChip name="scan.pdf" file={failed} />);
    expect(screen.getByRole("status")).toHaveTextContent("no selectable text (scanned?)");
  });

  it("removes the file", () => {
    const onRemove = vi.fn();
    render(<FileChip name="cells.pdf" file={file({ status: "ready" })} onRemove={onRemove} />);
    screen.getByRole("button", { name: "Remove cells.pdf" }).click();
    expect(onRemove).toHaveBeenCalledOnce();
  });
});
