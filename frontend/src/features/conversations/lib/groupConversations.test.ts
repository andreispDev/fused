import { describe, expect, it } from "vitest";
import type { Conversation, Folder } from "../../../shared/types/api";
import { groupConversations } from "./groupConversations";

function chat(id: string, pinned = false, folder_id: string | null = null): Conversation {
  return {
    id,
    title: id,
    pinned,
    folder_id,
    role_id: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };
}

const school: Folder = {
  id: "f1",
  name: "School",
  created_at: "2026-01-01T00:00:00Z",
  instructions: "",
  default_role_id: null,
};

describe("groupConversations", () => {
  it("puts pinned first, then folders, then the rest", () => {
    const groups = groupConversations(
      [chat("a"), chat("b", true, "f1"), chat("c", false, "f1"), chat("d", false, "gone")],
      [school],
    );

    expect(groups.pinned.map((c) => c.id)).toEqual(["b"]);
    expect(groups.folders[0]?.conversations.map((c) => c.id)).toEqual(["c"]);
    expect(groups.recent.map((c) => c.id)).toEqual(["a", "d"]);
  });

  it("keeps empty folders so they can be filled", () => {
    expect(groupConversations([], [school]).folders).toEqual([
      { folder: school, conversations: [] },
    ]);
  });
});
