import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AnswerMenu } from "./AnswerMenu";

async function openMenu(onChange = vi.fn(), language?: string) {
  render(
    <AnswerMenu
      language={language}
      length={undefined}
      defaults={{ language: "auto", length: "medium" }}
      onChange={onChange}
    />,
  );
  fireEvent.pointerDown(screen.getByRole("button", { name: /Answer language and length/ }), {
    button: 0,
    ctrlKey: false,
  });
  await act(async () => {});
  return onChange;
}

describe("AnswerMenu", () => {
  it("shows the settings' language and length on the button", () => {
    render(
      <AnswerMenu
        language={undefined}
        length={undefined}
        defaults={{ language: "filipino", length: "detailed" }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("button")).toHaveTextContent("Tagalog · Elaborated");
  });

  it("picks a Tagalog scenario for this chat", async () => {
    const onChange = await openMenu();

    fireEvent.click(screen.getByRole("menuitemradio", { name: "English, scenario in Tagalog" }));
    expect(onChange).toHaveBeenCalledWith({ language: "scenario_filipino" });
  });

  it("goes back to the settings' choice with Default", async () => {
    const onChange = await openMenu(vi.fn(), "filipino");

    fireEvent.click(screen.getByRole("menuitemradio", { name: "Same as my question (default)" }));
    expect(onChange).toHaveBeenCalledWith({ language: undefined });
  });
});
