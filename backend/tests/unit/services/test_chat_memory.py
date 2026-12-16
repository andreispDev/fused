"""chat_memory: what of a chat's past the model sees."""

from app.core.constants import HISTORY_OLD_ANSWER_CHARS, NOT_IN_DOCUMENT
from app.domain.enums import MessageRole
from app.domain.models import ChatTurn
from app.services.chat_memory import chat_memory

USER, BOT = MessageRole.USER, MessageRole.ASSISTANT


def test_refusals_and_their_questions_are_left_out() -> None:
    turns = [
        ChatTurn(USER, "How much leave?"),
        ChatTurn(BOT, "15 days."),
        ChatTurn(USER, "Wifi password?"),
        ChatTurn(BOT, NOT_IN_DOCUMENT),
        ChatTurn(USER, "And sick leave?"),
    ]

    assert [t.content for t in chat_memory(turns)] == [
        "How much leave?",
        "15 days.",
        "And sick leave?",
    ]


def test_older_answers_are_cut_and_the_newest_stays_whole() -> None:
    long = "x" * (HISTORY_OLD_ANSWER_CHARS * 3)
    turns = [ChatTurn(USER, "a"), ChatTurn(BOT, long), ChatTurn(USER, "b"), ChatTurn(BOT, long)]
    turns.append(ChatTurn(USER, "c"))

    memory = chat_memory(turns)

    assert len(memory[1].content) < len(long)
    assert memory[3].content == long
