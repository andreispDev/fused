import { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { afterEach, describe, expect, it } from "vitest";
import { applyText, textMapOf } from "./textMap";

let editor: Editor | null = null;
afterEach(() => editor?.destroy());

function makeEditor(html: string): Editor {
  editor = new Editor({ extensions: [StarterKit], content: html });
  return editor;
}

describe("textMap", () => {
  it("gives one line per paragraph", () => {
    const e = makeEditor("<p><strong>Dear Ana,</strong></p><p>I wants leave.</p>");

    expect(textMapOf(e.state.doc).text).toBe("Dear Ana,\nI wants leave.");
  });

  it("puts a grammar fix back in place and keeps the styling around it", () => {
    const e = makeEditor("<p><strong>Dear Ana,</strong></p><p>I wants <em>three</em> days.</p>");

    applyText(e, "Dear Ana,\nI want three days.");

    expect(e.getHTML()).toBe("<p><strong>Dear Ana,</strong></p><p>I want <em>three</em> days.</p>");
  });

  it("adds new lines as new paragraphs", () => {
    const e = makeEditor("<p>One</p>");

    applyText(e, "One\nTwo");

    expect(textMapOf(e.state.doc).text).toBe("One\nTwo");
  });
});
