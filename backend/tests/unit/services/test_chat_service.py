"""ChatService: one chat turn from question to saved answer."""

from collections.abc import AsyncIterator
from pathlib import Path

import pytest

from app.core.constants import FILE_STILL_INDEXING_MESSAGE
from app.core.errors import ConversationNotFound, FileNotReady, ModelNotPulled
from app.domain.enums import AnswerLanguage, AnswerLength, MessageRole, RoleBase, StreamEventType
from app.domain.models import Role, StreamEvent
from app.schemas.chat import ChatRequest
from app.schemas.settings import UserSettings
from app.services.chat_service import with_chat_choices
from tests.conftest import make_test_container
from tests.fakes.fake_llm import FakeLLM


def ask(conversation_id: str, message: str, **choices: object) -> ChatRequest:
    return ChatRequest.model_validate(
        {"conversation_id": conversation_id, "message": message, **choices}
    )


async def collect(events: object) -> list[StreamEvent]:
    return [event async for event in events]  # type: ignore[attr-defined]


async def test_streams_tokens_then_saves_both_messages() -> None:
    container = make_test_container(llm=FakeLLM(tokens=["Hi", "!"]))
    conversation = container.conversations.create()

    events = await collect(await container.chat.reply(ask(conversation.id, "Hello")))

    assert [e.data["text"] for e in events if e.type == StreamEventType.TOKEN] == ["Hi", "!"]
    assert events[-1].type == StreamEventType.DONE
    saved = container.conversations.detail(conversation.id).messages
    assert [(m.role, m.content) for m in saved] == [
        (MessageRole.USER, "Hello"),
        (MessageRole.ASSISTANT, "Hi!"),
    ]


async def test_first_message_gives_the_conversation_a_title() -> None:
    container = make_test_container(llm=FakeLLM(completion='Title: "Greeting Chat."'))
    conversation = container.conversations.create()

    events = await collect(await container.chat.reply(ask(conversation.id, "Hello")))

    assert events[-1].data["title"] == "Greeting Chat"
    assert container.conversations.detail(conversation.id).title == "Greeting Chat"


async def test_conversation_with_a_title_is_not_retitled() -> None:
    llm = FakeLLM()
    container = make_test_container(llm=llm)
    conversation = container.conversations.create("My notes")

    await collect(await container.chat.reply(ask(conversation.id, "Hello")))

    assert llm.complete_calls == []


async def test_only_the_last_n_messages_are_sent_as_memory() -> None:
    llm = FakeLLM()
    container = make_test_container(llm=llm)
    container.settings.update({"model": {"memory_messages": 4}})
    conversation = container.conversations.create("Long chat")

    for question in ["q1", "q2", "q3"]:
        await collect(await container.chat.reply(ask(conversation.id, question)))

    messages, _options = llm.stream_calls[-1]
    assert messages[0].role == MessageRole.SYSTEM
    # 5 messages exist (q1, answer, q2, answer, q3); only the last 4 are remembered.
    assert [m.content for m in messages[1:]] == ["Hello there", "q2", "Hello there", "q3"]


async def test_settings_choose_the_model_and_temperature() -> None:
    llm = FakeLLM()
    container = make_test_container(llm=llm)
    container.settings.update({"model": {"chat_model": "phi3:3.8b", "general_temperature": 0.3}})
    conversation = container.conversations.create("x")

    await collect(await container.chat.reply(ask(conversation.id, "Hello")))

    _messages, options = llm.stream_calls[0]
    assert (options.model, options.temperature) == ("phi3:3.8b", 0.3)


async def test_llm_error_becomes_an_error_event_and_keeps_the_partial_answer() -> None:
    llm = FakeLLM(tokens=["Part"], error=ModelNotPulled("qwen3:4b-instruct"))
    container = make_test_container(llm=llm)
    conversation = container.conversations.create("x")

    events = await collect(await container.chat.reply(ask(conversation.id, "Hello")))

    assert events[-1].type == StreamEventType.ERROR
    assert events[-1].data["error"] == "model_not_pulled"
    assert "ollama pull qwen3:4b-instruct" in events[-1].data["message"]
    assert container.conversations.detail(conversation.id).messages[-1].content == "Part"


async def test_deleting_the_chat_while_answering_ends_the_stream_cleanly() -> None:
    container = make_test_container(llm=FakeLLM(tokens=["a", "b"]))
    conversation = container.conversations.create()
    stream = await container.chat.reply(ask(conversation.id, "Hello"))

    first = await anext(stream)
    await container.conversations.delete(conversation.id)
    rest = await collect(stream)

    assert first.type == StreamEventType.TOKEN
    assert rest[-1] == StreamEvent.done(message_id=None, title=None)


async def test_unknown_conversation_fails_before_streaming() -> None:
    container = make_test_container()

    with pytest.raises(ConversationNotFound):
        await container.chat.reply(ask("missing", "Hello"))


async def test_a_file_still_indexing_is_refused_with_a_clear_message(tmp_path: Path) -> None:
    container = make_test_container(tmp_path)
    conversation = container.conversations.create()
    await container.files.upload(conversation.id, "a.txt", "text/plain", pieces(b"Text."))

    with pytest.raises(FileNotReady) as raised:  # indexing has not run yet
        await container.chat.reply(ask(conversation.id, "What is in the file?"))

    assert raised.value.message == FILE_STILL_INDEXING_MESSAGE


async def pieces(data: bytes) -> AsyncIterator[bytes]:
    yield data


async def test_chat_level_and_theme_override_settings_and_simpler_goes_one_level_down() -> None:
    llm = FakeLLM()
    container = make_test_container(llm=llm)
    conversation = container.conversations.create("x")

    request = ask(conversation.id, "What is DNS?", level="expert", theme="cooking", simpler=True)
    await collect(await container.chat.reply(request))

    [system, *_] = llm.stream_calls[0][0]
    assert "beginner adult" in system.content  # expert -> standard
    assert "cooking" in system.content
    assert "different analogy" in system.content


async def test_chat_format_choice_overrides_settings() -> None:
    llm = FakeLLM()
    container = make_test_container(llm=llm)
    conversation = container.conversations.create("x")

    await collect(await container.chat.reply(ask(conversation.id, "hi", answer_format="plain")))

    [system, *_] = llm.stream_calls[0][0]
    assert "normal chat message" in system.content
    assert "Quick Answer" not in system.content


async def test_only_questions_about_changing_facts_get_the_outdated_warning() -> None:
    llm = FakeLLM()
    container = make_test_container(llm=llm)
    chat = container.conversations.create("x")

    await collect(await container.chat.reply(ask(chat.id, "What is the latest iPhone?")))
    await collect(await container.chat.reply(ask(chat.id, "What is photosynthesis?")))

    [latest, timeless] = [call[0][0].content for call in llm.stream_calls]
    assert "may have changed" in latest and "TODAY'S DATE" in latest
    assert "may have changed" not in timeless and "TODAY'S DATE" in timeless


def test_the_chats_language_and_length_win_over_settings() -> None:
    role = Role(id="tutor", name="Tutor", base=RoleBase.TUTOR)
    request = ChatRequest(
        conversation_id="c1",
        message="Hi",
        language=AnswerLanguage.FILIPINO,
        length=AnswerLength.SHORT,
    )
    learning = with_chat_choices(UserSettings(), request, role).learning

    assert learning.answer_language == AnswerLanguage.FILIPINO
    assert learning.length == AnswerLength.SHORT


def test_without_a_chat_choice_the_settings_apply() -> None:
    role = Role(id="tutor", name="Tutor", base=RoleBase.TUTOR)
    request = ChatRequest(conversation_id="c1", message="Hi")
    learning = with_chat_choices(UserSettings(), request, role).learning

    assert learning.answer_language == AnswerLanguage.AUTO
    assert learning.length == AnswerLength.MEDIUM
