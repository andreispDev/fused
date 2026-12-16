"""FollowUpService: three "Ask next" questions from one JSON call."""

from app.core.container import Container
from app.domain.enums import ChatMode, MessageRole
from app.services.follow_up_service import clean_questions
from tests.conftest import make_test_container
from tests.fakes.fake_llm import FakeLLM

REPLY = '{"questions": ["What is a router?", " ", "What is a router?", "Why DNS?", "How?", "x"]}'


def test_questions_are_trimmed_deduplicated_and_capped_at_three() -> None:
    assert clean_questions(REPLY) == ["What is a router?", "Why DNS?", "How?"]
    assert clean_questions("not json") == []


def chat_with_one_answer(llm: FakeLLM) -> tuple[Container, str]:
    container = make_test_container(llm=llm)
    conversation = container.conversations.create("x")
    history = container.chat._history  # noqa: SLF001 - set up the turns directly
    history.save_message(conversation.id, MessageRole.USER, "What is DNS?", ChatMode.GENERAL)
    history.save_message(conversation.id, MessageRole.ASSISTANT, "DNS is...", ChatMode.GENERAL)
    return container, conversation.id


async def test_suggests_from_the_last_question_and_answer_as_json() -> None:
    llm = FakeLLM(completion=REPLY)
    container, chat_id = chat_with_one_answer(llm)

    questions = await container.follow_ups.suggest(chat_id)

    assert questions == ["What is a router?", "Why DNS?", "How?"]
    [(messages, options)] = llm.complete_calls
    assert options.json_mode
    assert "What is DNS?" in messages[-1].content and "DNS is..." in messages[-1].content


async def test_turned_off_means_no_call() -> None:
    llm = FakeLLM(completion=REPLY)
    container, chat_id = chat_with_one_answer(llm)
    container.settings.update({"learning": {"follow_ups": False}})

    assert await container.follow_ups.suggest(chat_id) == []
    assert llm.complete_calls == []
