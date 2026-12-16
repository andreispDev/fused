"""SQLite repositories for conversations and messages."""

from dataclasses import replace
from datetime import UTC, datetime, timedelta

from app.db.engine import SessionFactory
from app.domain.enums import ChatMode, MessageRole
from app.domain.models import Conversation, Message
from app.repositories.conversation_repo import SqlConversationRepository
from app.repositories.message_repo import SqlMessageRepository
from tests.fakes.fake_cipher import PlainCipher

T0 = datetime(2026, 1, 1, tzinfo=UTC)


def conversation(conversation_id: str, minutes: int) -> Conversation:
    when = T0 + timedelta(minutes=minutes)
    return Conversation(id=conversation_id, title=conversation_id, created_at=when, updated_at=when)


def message(conversation_id: str, minutes: int, content: str) -> Message:
    return Message(
        id=f"{conversation_id}-{minutes}",
        conversation_id=conversation_id,
        role=MessageRole.USER,
        content=content,
        mode=ChatMode.GENERAL,
        created_at=T0 + timedelta(minutes=minutes),
    )


def test_lists_most_recently_used_first(sessions: SessionFactory) -> None:
    repo = SqlConversationRepository(sessions, PlainCipher())
    repo.save(conversation("old", 1))
    repo.save(conversation("new", 2))
    repo.save(replace(conversation("old", 1), updated_at=T0 + timedelta(minutes=5)))

    assert [c.id for c in repo.list_recent()] == ["old", "new"]


def test_dates_come_back_in_utc(sessions: SessionFactory) -> None:
    repo = SqlConversationRepository(sessions, PlainCipher())
    repo.save(conversation("a", 1))

    loaded = repo.get("a")

    assert loaded is not None
    assert loaded.created_at == T0 + timedelta(minutes=1)


def test_recent_returns_the_last_n_messages_oldest_first(sessions: SessionFactory) -> None:
    SqlConversationRepository(sessions, PlainCipher()).save(conversation("a", 0))
    messages = SqlMessageRepository(sessions, PlainCipher())
    for minute, text in enumerate(["one", "two", "three"], start=1):
        messages.save(message("a", minute, text))

    assert [m.content for m in messages.recent("a", 2)] == ["two", "three"]


def test_deleting_a_conversation_deletes_its_messages(sessions: SessionFactory) -> None:
    conversations, messages = SqlConversationRepository(
        sessions, PlainCipher()
    ), SqlMessageRepository(sessions, PlainCipher())
    conversations.save(conversation("a", 0))
    messages.save(message("a", 1, "hi"))

    assert conversations.delete("a") is True
    assert conversations.get("a") is None
    assert messages.list_for_conversation("a") == []
    assert conversations.delete("a") is False
