import { fireEvent, render, screen } from "@testing-library/react";
import { X } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { IconButton } from "./IconButton";

describe("IconButton", () => {
  it("is named by its label and shows it as a tooltip", () => {
    const onClick = vi.fn();
    render(<IconButton icon={X} label="Close" onClick={onClick} />);

    const button = screen.getByRole("button", { name: "Close" });
    fireEvent.click(button);

    expect(button).toHaveAttribute("title", "Close");
    expect(onClick).toHaveBeenCalledOnce();
  });
});
