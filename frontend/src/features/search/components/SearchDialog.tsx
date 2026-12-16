import { useState } from "react";
import { Dialog } from "../../../shared/components/Dialog";
import { SegmentedControl } from "../../../shared/components/SegmentedControl";
import type { SearchHit } from "../../../shared/types/api";
import { useJumpToMessage } from "../../chat";
import { useActiveConversation } from "../../conversations";
import { MIN_QUERY_CHARS, useMessageSearch } from "../hooks/useMessageSearch";
import { useSearchDialog } from "../searchDialogStore";
import { SearchHitButton } from "./SearchHitButton";

type Scope = "all" | "this";

function Status({ text }: { text: string }) {
  return <p className="px-3 py-6 text-center text-sm text-fg-subtle">{text}</p>;
}

/** Find words in this chat or in all chats, then jump to the message. */
export function SearchDialog() {
  const { isOpen, close } = useSearchDialog();
  const { activeId, setActiveId } = useActiveConversation();
  const jumpTo = useJumpToMessage((state) => state.jumpTo);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const inThisChat = scope === "this" && activeId !== null;
  const search = useMessageSearch(query, inThisChat ? activeId : null);

  const open = (hit: SearchHit) => {
    setActiveId(hit.conversation_id);
    jumpTo(hit.message_id);
    close();
  };

  let results = <Status text={`Type at least ${MIN_QUERY_CHARS} letters.`} />;
  if (search.error) results = <Status text={search.error} />;
  else if (search.hits.length > 0)
    results = (
      <ul className="flex flex-col gap-0.5">
        {search.hits.map((hit) => (
          <li key={hit.message_id}>
            <SearchHitButton hit={hit} words={search.words} onOpen={open} />
          </li>
        ))}
      </ul>
    );
  else if (search.hasSearched && !search.isSearching)
    results = <Status text="No messages found." />;

  return (
    <Dialog title="Search chats" isOpen={isOpen} onClose={close}>
      <div className="flex flex-col gap-4">
        <input
          type="search"
          data-initial-focus
          aria-label="Search words"
          placeholder="Words to find…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-10 rounded-lg border border-border bg-bg px-3 text-sm placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
        />
        {activeId && (
          <SegmentedControl
            label="Look in"
            value={scope}
            options={[
              { value: "all", label: "All chats" },
              { value: "this", label: "This chat" },
            ]}
            onChange={setScope}
          />
        )}
        <div aria-live="polite" className="-mx-3 max-h-[50vh] overflow-y-auto">
          {results}
          {search.hasMore && <Status text="Showing the newest 50. Add a word to narrow it down." />}
        </div>
      </div>
    </Dialog>
  );
}
