"""PromptBuilder: turns settings + conversation into LLM messages. Services never write prompts."""

from app.core.constants import TITLE_SOURCE_MAX_CHARS
from app.domain.enums import ChatMode, MessageRole, ScenarioTheme, SummaryStyle
from app.domain.models import ChatTurn, Chunk, ScoredChunk
from app.prompts.answer_style import (
    ANSWER_STYLE,
    LENGTH_TEXT,
    LEVEL_TEXT,
    QUIZ_BLOCK,
    SCENARIO_HEADING,
    THEME_TEXT,
)
from app.prompts.document import (
    DOCUMENT_INTRO,
    DOCUMENT_SCENARIO_HEADING,
    DOCUMENT_SCENARIO_RULE,
    DOCUMENT_USER,
    PASSAGE_BLOCK,
    PASSAGE_SEPARATOR,
)
from app.prompts.general import GENERAL_INTRO
from app.prompts.grammar import GRAMMAR_SYSTEM, GRAMMAR_USER, SCOPE_TEXT, VARIANT_TEXT
from app.prompts.summary import (
    STYLE_TEXT,
    SUMMARY_MAP,
    SUMMARY_REDUCE,
    SUMMARY_SYSTEM,
    TABLES_MAP,
)
from app.prompts.title import TITLE_SYSTEM, TITLE_USER
from app.schemas.settings import GrammarSettings, LearningSettings

# Per mode: the intro, and how the scenario section is labeled (heading, extra rule).
MODE_INTROS: dict[ChatMode, str] = {
    ChatMode.GENERAL: GENERAL_INTRO,
    ChatMode.DOCUMENT: DOCUMENT_INTRO,
}
MODE_SCENARIOS: dict[ChatMode, tuple[str, str]] = {
    ChatMode.GENERAL: (SCENARIO_HEADING, ""),
    ChatMode.DOCUMENT: (DOCUMENT_SCENARIO_HEADING, DOCUMENT_SCENARIO_RULE),
}


class PromptBuilder:
    """Builds every prompt from the user's settings, on every request."""

    def system(self, mode: ChatMode, learning: LearningSettings) -> str:
        """The system prompt for a mode, with the teaching style filled in."""
        heading, rule = MODE_SCENARIOS[mode]
        style = ANSWER_STYLE.format(
            scenario_heading=heading,
            scenario_rule=rule,
            theme=self._theme_text(learning),
            quiz_block=QUIZ_BLOCK if learning.quiz else "",
            level=LEVEL_TEXT[learning.level],
            length=LENGTH_TEXT[learning.length],
        )
        return MODE_INTROS[mode] + style

    def general(self, history: list[ChatTurn], learning: LearningSettings) -> list[ChatTurn]:
        """Messages for a General-mode answer: system prompt, then the recent history."""
        system = ChatTurn(MessageRole.SYSTEM, self.system(ChatMode.GENERAL, learning))
        return [system, *history]

    def document(
        self, question: str, passages: list[ScoredChunk], learning: LearningSettings
    ) -> list[ChatTurn]:
        """Messages for a Document-mode answer: strict system prompt, then passages + question.

        No chat history: earlier answers could carry facts that are not in the document.
        """
        system = ChatTurn(MessageRole.SYSTEM, self.system(ChatMode.DOCUMENT, learning))
        context = self.passages([passage.chunk for passage in passages])
        user_text = DOCUMENT_USER.format(passages=context, question=question)
        return [system, ChatTurn(MessageRole.USER, user_text)]

    def summary_notes(self, section: list[Chunk], learning: LearningSettings) -> list[ChatTurn]:
        """Map step: bullet notes on one section of a file."""
        return self._summary(SUMMARY_MAP.format(passages=self.passages(section)), learning)

    def summary(
        self, notes: list[str], style: SummaryStyle, learning: LearningSettings
    ) -> list[ChatTurn]:
        """Reduce step: one summary of the whole file from its section notes (or raw passages)."""
        text = SUMMARY_REDUCE.format(style=STYLE_TEXT[style], notes=PASSAGE_SEPARATOR.join(notes))
        return self._summary(text, learning)

    def tables(self, section: list[Chunk], learning: LearningSettings) -> list[ChatTurn]:
        """Copy the tables of one section as Markdown tables."""
        return self._summary(TABLES_MAP.format(passages=self.passages(section)), learning)

    @staticmethod
    def passages(chunks: list[Chunk]) -> str:
        """Chunks as page-tagged passages, like Document mode shows them."""
        blocks = [PASSAGE_BLOCK.format(page=c.page, text=c.text) for c in chunks]
        return PASSAGE_SEPARATOR.join(blocks)

    @staticmethod
    def _summary(user_text: str, learning: LearningSettings) -> list[ChatTurn]:
        system = SUMMARY_SYSTEM.format(level=LEVEL_TEXT[learning.level])
        return [ChatTurn(MessageRole.SYSTEM, system), ChatTurn(MessageRole.USER, user_text)]

    def grammar(self, text: str, grammar: GrammarSettings) -> list[ChatTurn]:
        """Messages that ask for English corrections of the user's text, as JSON."""
        system = GRAMMAR_SYSTEM.format(
            scope=SCOPE_TEXT[grammar.strictness], variant=VARIANT_TEXT[grammar.english_variant]
        )
        return [
            ChatTurn(MessageRole.SYSTEM, system),
            ChatTurn(MessageRole.USER, GRAMMAR_USER.format(text=text)),
        ]

    def title(self, first_message: str) -> list[ChatTurn]:
        """Messages that ask for a short conversation title."""
        user_text = TITLE_USER.format(message=first_message[:TITLE_SOURCE_MAX_CHARS])
        return [ChatTurn(MessageRole.SYSTEM, TITLE_SYSTEM), ChatTurn(MessageRole.USER, user_text)]

    @staticmethod
    def _theme_text(learning: LearningSettings) -> str:
        custom = learning.custom_theme.strip()
        if learning.theme == ScenarioTheme.CUSTOM and custom:
            return custom
        return THEME_TEXT.get(learning.theme, THEME_TEXT[ScenarioTheme.AUTO])
