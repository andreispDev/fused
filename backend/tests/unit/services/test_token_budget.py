"""fit_to_context: prompts always fit the context window, instructions first."""

from app.core.constants import TRIMMED_TEXT_MARKER
from app.domain.enums import MessageRole
from app.domain.models import ChatTurn
from app.services.token_budget import estimate_tokens, fit_to_context, prompt_budget

SYSTEM = ChatTurn(MessageRole.SYSTEM, "Teach in plain words. " * 20)
USER, ASSISTANT = MessageRole.USER, MessageRole.ASSISTANT


def chat(pairs: int, answer_chars: int = 4000) -> list[ChatTurn]:
    turns: list[ChatTurn] = []
    for n in range(pairs):
        turns += [ChatTurn(USER, f"Question {n}?"), ChatTurn(ASSISTANT, "a" * answer_chars)]
    return turns


def total(messages: list[ChatTurn]) -> int:
    return sum(estimate_tokens(m.content) for m in messages)


def test_a_short_chat_is_sent_unchanged() -> None:
    messages = [SYSTEM, *chat(2, 200), ChatTurn(USER, "Next?")]

    assert fit_to_context(messages, 8192) == messages


def test_a_long_chat_drops_the_oldest_messages_and_keeps_instructions_and_question() -> None:
    question = ChatTurn(USER, "And the last one?")
    messages = [SYSTEM, *chat(6), question]  # about 7,000 tokens of answers

    fitted = fit_to_context(messages, 4096)

    assert fitted[0] == SYSTEM and fitted[-1] == question
    assert len(fitted) < len(messages)
    assert fitted[1].role == USER  # memory starts with a question, not half a pair
    assert fitted[-2] == messages[-2]  # the newest answer is kept
    assert total(fitted) <= prompt_budget(4096)


def test_a_huge_question_keeps_its_start_and_end() -> None:
    text = "START " + "x" * 50_000 + " please summarize this END"
    fitted = fit_to_context([SYSTEM, ChatTurn(USER, text)], 4096)

    content = fitted[-1].content
    assert content.startswith("START") and content.endswith("summarize this END")
    assert TRIMMED_TEXT_MARKER in content
    assert total(fitted) <= prompt_budget(4096)


def test_the_answer_always_has_room() -> None:
    assert prompt_budget(8192) == 8192 - 2048
    assert prompt_budget(2048) == 2048 - 512  # a quarter of a small window
