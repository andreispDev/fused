"""PromptBuilder: turns settings + conversation into LLM messages. Services never write prompts."""

from app.core.constants import TITLE_SOURCE_MAX_CHARS
from app.domain.enums import ChatMode, MessageRole, ScenarioTheme
from app.domain.models import ChatTurn
from app.prompts.answer_style import ANSWER_STYLE, LENGTH_TEXT, LEVEL_TEXT, QUIZ_BLOCK, THEME_TEXT
from app.prompts.general import GENERAL_INTRO
from app.prompts.title import TITLE_SYSTEM, TITLE_USER
from app.schemas.settings import LearningSettings

# One intro per mode. Document mode adds its entry in Phase 3.
MODE_INTROS: dict[ChatMode, str] = {ChatMode.GENERAL: GENERAL_INTRO}


class PromptBuilder:
    """Builds every prompt from the user's settings, on every request."""

    def system(self, mode: ChatMode, learning: LearningSettings) -> str:
        """The system prompt for a mode, with the teaching style filled in."""
        style = ANSWER_STYLE.format(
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
