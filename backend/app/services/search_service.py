"""Finds words in saved chats (works on encrypted chats too: messages are read decrypted)."""

import re

from app.core.constants import SEARCH_MAX_RESULTS, SEARCH_SNIPPET_CHARS
from app.domain.interfaces import ConversationRepository, MessageRepository
from app.domain.models import Message
from app.schemas.search import SearchHit, SearchResponse

# Markdown marks (headings, bold, code, quotes, table bars) read as noise in a short preview.
_MARKDOWN_MARKS = re.compile(r"[#*`>|]+")


def snippet(text: str, word: str, width: int = SEARCH_SNIPPET_CHARS) -> str:
    """About `width` characters of `text` around the first `word`, on one line, no Markdown."""
    flat = " ".join(_MARKDOWN_MARKS.sub("", text).split())
    start = max(0, flat.casefold().find(word) - width // 3)
    piece = flat[start : start + width]
    prefix = "…" if start > 0 else ""
    suffix = "…" if start + width < len(flat) else ""
    return f"{prefix}{piece}{suffix}"


class SearchService:
    """Search in one chat or in all chats."""

    def __init__(self, messages: MessageRepository, conversations: ConversationRepository) -> None:
        self._messages = messages
        self._conversations = conversations

    def search(self, query: str, conversation_id: str | None = None) -> SearchResponse:
        """Messages containing every word of `query` (any case), newest first."""
        words = query.casefold().split()
        matches = [
            message
            for message in self._messages.list_newest_first(conversation_id)
            if all(word in message.content.casefold() for word in words)
        ]
        titles = {chat.id: chat.title for chat in self._conversations.list_recent()}
        hits = [self._hit(m, words[0], titles) for m in matches[:SEARCH_MAX_RESULTS]]
        return SearchResponse(hits=hits, has_more=len(matches) > SEARCH_MAX_RESULTS)

    @staticmethod
    def _hit(message: Message, word: str, titles: dict[str, str]) -> SearchHit:
        return SearchHit(
            conversation_id=message.conversation_id,
            conversation_title=titles.get(message.conversation_id, ""),
            message_id=message.id,
            role=message.role,
            snippet=snippet(message.content, word),
            created_at=message.created_at,
        )
