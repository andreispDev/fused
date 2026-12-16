import { describe, expect, it } from "vitest";
import type { ConversationDetail } from "../../../shared/types/api";
import { conversationToMarkdown } from "./exportConversation";

const CHAT = {
  id: "c1",
  title: "Plants",
  active_file_id: null,
  pinned: false,
  folder_id: null,
  created_at: "",
  updated_at: "",
  active_file: null,
  messages: [
    {
      id: "1",
      role: "user",
      content: "What is photosynthesis?",
      mode: "general",
      created_at: "",
      sources: [],
    },
    {
      id: "2",
      role: "assistant",
      content: "## 🧭 Quick Answer\nPlants make food.",
      mode: "document",
      created_at: "",
      sources: [
        { page: 4, chunk_index: 0, score: 0.8, snippet: "" },
        { page: 2, chunk_index: 1, score: 0.7, snippet: "" },
      ],
    },
  ],
} as ConversationDetail;

describe("conversationToMarkdown", () => {
  it("writes the title, each turn with its speaker, and the answer's pages", () => {
    expect(conversationToMarkdown(CHAT)).toBe(
      "# Plants\n\n**You**\n\nWhat is photosynthesis?\n\n---\n\n" +
        "**Train of Thoughts**\n\n## 🧭 Quick Answer\nPlants make food.\n\n*Sources: pages 2, 4*\n",
    );
  });
});
