"""PromptBuilder: turns settings + conversation into LLM messages. Services never write prompts."""

import json
from collections.abc import Mapping
from dataclasses import replace
from datetime import date

from app.core.constants import (
    DATE_EXAMPLE_YEAR,
    FOLLOW_UP_SOURCE_MAX_CHARS,
    MEMORY_MAX_FACTS,
    TITLE_SOURCE_MAX_CHARS,
)
from app.domain.enums import (
    AnswerFormat,
    AnswerLanguage,
    ChatMode,
    ClarityExtra,
    MessageRole,
    ScenarioTheme,
    SummaryStyle,
)
from app.domain.models import NO_CONTEXT, ChatContext, ChatTurn, Chunk, ScoredChunk
from app.prompts.answer_style import (
    FORMAT_RULE,
    GLOSSARY_SECTION,
    LANGUAGE_REMINDER,
    LANGUAGE_TEXT,
    LENGTH_REMINDER,
    LENGTH_TEXT,
    LEVEL_TEXT,
    OPTIONAL_SCENARIO_RULE,
    OUTLINE_SECTION,
    PLAIN_STYLE,
    QUICK_SECTION,
    QUIZ_SECTION,
    SCENARIO_EMOJI,
    SCENARIO_HEADING,
    SCENARIO_TEXT,
    SECTION,
    SIMPLER_NOTE,
    STEPS_SECTION,
    STYLE_INTRO,
    STYLE_OUTRO,
    TAGALOG_SCENARIO_RULE,
    TAKEAWAYS_SECTION,
    THEME_TEXT,
)
from app.prompts.clarity import clarity_note
from app.prompts.document import (
    DOCUMENT_INTRO,
    DOCUMENT_SCENARIO_HEADING,
    DOCUMENT_SCENARIO_RULE,
    DOCUMENT_USER,
    EARLIER_QUESTION_HINT,
    FILE_NOTES_LABEL,
    FILE_PASSAGE_BLOCK,
    PASSAGE_BLOCK,
    PASSAGE_SEPARATOR,
)
from app.prompts.explain import EXPLAIN_SYSTEM, EXPLAIN_USER
from app.prompts.follow_ups import FOLLOW_UPS_SCOPE, FOLLOW_UPS_SYSTEM, FOLLOW_UPS_USER
from app.prompts.general import DATE_NOTE, FRESHNESS_NOTE, GENERAL_INTRO
from app.prompts.grammar import (
    GRAMMAR_EXPLAIN_SYSTEM,
    GRAMMAR_EXPLAIN_USER,
    GRAMMAR_SYSTEM,
    GRAMMAR_USER,
    KEEP_WORDS,
    SCOPE_TEXT,
    TONE_TEXT,
    VARIANT_TEXT,
)
from app.prompts.memory import (
    MEMORY_UPDATE_PROMPT,
    NO_KNOWN_FACTS,
    NO_PURPOSE,
    PROJECT_MEMORY_PROMPT,
    USER_FACTS_NOTE,
)
from app.prompts.rewrite import REWRITE_SYSTEM, REWRITE_USER
from app.prompts.rewrite import STYLE_TEXT as REWRITE_STYLE_TEXT
from app.prompts.roles import ROLE_NOTES, document_tone_note, project_facts_note, role_note
from app.prompts.summary import (
    STYLE_TEXT,
    SUMMARY_MAP,
    SUMMARY_REDUCE,
    SUMMARY_SYSTEM,
    TABLES_MAP,
)
from app.prompts.title import TITLE_SYSTEM, TITLE_USER
from app.prompts.vision import VISION_PROMPT
from app.schemas.settings import GrammarSettings, LearningSettings, UserSettings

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

    def system(
        self,
        mode: ChatMode,
        learning: LearningSettings,
        *,
        analogies: bool = True,
        simpler: bool = False,
    ) -> str:
        """The system prompt for a mode, with the teaching style built from the settings."""
        outro = STYLE_OUTRO.format(
            level=LEVEL_TEXT[learning.level],
            length=LENGTH_TEXT[learning.length],
            language=LANGUAGE_TEXT[learning.answer_language],
        )
        note = SIMPLER_NOTE if simpler else ""
        if learning.answer_format == AnswerFormat.PLAIN:
            return f"{MODE_INTROS[mode]}{STYLE_INTRO}{PLAIN_STYLE}\n{outro}{note}"
        body = self._lesson_sections(mode, learning, analogies=analogies)
        rule = FORMAT_RULE[learning.answer_format]
        return f"{MODE_INTROS[mode]}{STYLE_INTRO}{rule}\n\n{body}\n{outro}{note}"

    def _lesson_sections(
        self, mode: ChatMode, learning: LearningSettings, *, analogies: bool
    ) -> str:
        sections = [QUICK_SECTION, OUTLINE_SECTION, STEPS_SECTION]
        if not learning.outline:
            sections.remove(OUTLINE_SECTION)
        if analogies:
            sections.append(self._scenario(mode, learning))
        sections.append(TAKEAWAYS_SECTION)
        if learning.glossary:
            sections.append(GLOSSARY_SECTION)
        if learning.quiz:
            sections.append(QUIZ_SECTION)
        return "\n\n".join(self._section(*section, learning.emoji_headers) for section in sections)

    def general(  # noqa: PLR0913  (keyword-only switches)
        self,
        history: list[ChatTurn],
        learning: LearningSettings,
        today: date,
        *,
        simpler: bool = False,
        extras: tuple[ClarityExtra, ...] = (),
        changing_facts: bool = False,
        user_facts: tuple[str, ...] = (),
        context: ChatContext = NO_CONTEXT,
    ) -> list[ChatTurn]:
        """Messages for a General-mode answer: system prompt with today's date, then history.

        changing_facts: the question is about news, prices, office holders, latest versions...
        """
        prompt = self.system(ChatMode.GENERAL, learning, simpler=simpler)
        # Last, so the long teaching style before it stays the same and Ollama can reuse it.
        prompt += DATE_NOTE.format(
            today=today.strftime("%A, %B %d, %Y"),
            year=today.year,
            since_2020=today.year - DATE_EXAMPLE_YEAR,
        )
        prompt += role_note(context)
        if user_facts:
            prompt += USER_FACTS_NOTE.format(facts="\n".join(f"- {fact}" for fact in user_facts))
        prompt += project_facts_note(context.project_facts)
        if changing_facts:
            prompt += FRESHNESS_NOTE
        # Next to the question: a small model skips requests at the end of a long system prompt.
        note = clarity_note(extras, ChatMode.GENERAL, self._theme_text(learning))
        note += self._reminders(learning)
        if note and history:
            history = [*history[:-1], replace(history[-1], content=history[-1].content + note)]
        return [ChatTurn(MessageRole.SYSTEM, prompt), *history]

    def explain_term(self, term: str, context: str, learning: LearningSettings) -> list[ChatTurn]:
        """Ask for a short explanation of a highlighted word, in the user's level and language."""
        system = EXPLAIN_SYSTEM.format(
            level=LEVEL_TEXT[learning.level], language=LANGUAGE_TEXT[learning.answer_language]
        )
        user = EXPLAIN_USER.format(term=term, context=context or term)
        return [ChatTurn(MessageRole.SYSTEM, system), ChatTurn(MessageRole.USER, user)]

    @staticmethod
    def project_memory_update(purpose: str, known: list[str], message: str) -> list[ChatTurn]:
        """Ask which facts a project should add or remove after the user's new message."""
        numbered = "\n".join(f"{n}. {fact}" for n, fact in enumerate(known, start=1))
        prompt = PROJECT_MEMORY_PROMPT.format(
            purpose=purpose or NO_PURPOSE, facts=numbered or NO_KNOWN_FACTS, message=message
        )
        return [ChatTurn(MessageRole.USER, prompt)]

    def memory_update(self, facts: list[str], message: str) -> list[ChatTurn]:
        """Ask for the updated list of facts about the user after their new message."""
        prompt = MEMORY_UPDATE_PROMPT.format(
            facts=json.dumps(facts, ensure_ascii=False),
            message=message,
            max_facts=MEMORY_MAX_FACTS,
        )
        return [ChatTurn(MessageRole.USER, prompt)]

    def document(  # noqa: PLR0913  (keyword-only switches)
        self,
        question: str,
        passages: list[ScoredChunk],
        settings: UserSettings,
        *,
        simpler: bool = False,
        extras: tuple[ClarityExtra, ...] = (),
        earlier_questions: tuple[str, ...] = (),
        file_names: Mapping[str, str] | None = None,
        context: ChatContext = NO_CONTEXT,
    ) -> list[ChatTurn]:
        """Messages for a Document-mode answer: strict system prompt, then passages + question.

        No earlier answers: they could carry facts that are not in the document. Earlier
        questions only (they hold no facts) so follow-ups like "and the second one?" make sense.
        """
        prompt = self.system(
            ChatMode.DOCUMENT,
            settings.learning,
            analogies=settings.document.analogies,
            simpler=simpler,
        )
        prompt += ROLE_NOTES[context.role] + document_tone_note(context)
        passages_text = self.passages([passage.chunk for passage in passages], file_names)
        if earlier_questions:
            question += EARLIER_QUESTION_HINT.format(previous=earlier_questions[-1])
        user_text = DOCUMENT_USER.format(passages=passages_text, question=question)
        user_text += clarity_note(extras, ChatMode.DOCUMENT, self._theme_text(settings.learning))
        user_text += self._reminders(settings.learning)
        return [ChatTurn(MessageRole.SYSTEM, prompt), ChatTurn(MessageRole.USER, user_text)]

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
    def passages(chunks: list[Chunk], file_names: Mapping[str, str] | None = None) -> str:
        """Chunks as page-tagged passages; with several files, each also names its file."""
        if not file_names or len(file_names) < 2:
            blocks = [PASSAGE_BLOCK.format(page=c.page, text=c.text) for c in chunks]
        else:
            blocks = [
                FILE_PASSAGE_BLOCK.format(
                    file=file_names.get(c.file_id, ""), page=c.page, text=c.text
                )
                for c in chunks
            ]
        return PASSAGE_SEPARATOR.join(blocks)

    @staticmethod
    def file_notes(file_name: str, notes: str) -> str:
        """Summary notes of one section, labeled with its file (chats with several files)."""
        return FILE_NOTES_LABEL.format(file=file_name, text=notes)

    @staticmethod
    def _summary(user_text: str, learning: LearningSettings) -> list[ChatTurn]:
        system = SUMMARY_SYSTEM.format(level=LEVEL_TEXT[learning.level])
        return [ChatTurn(MessageRole.SYSTEM, system), ChatTurn(MessageRole.USER, user_text)]

    def grammar(self, text: str, grammar: GrammarSettings) -> list[ChatTurn]:
        """Messages that ask for English corrections of the user's text, as JSON."""
        words = ", ".join(grammar.dictionary)
        system = GRAMMAR_SYSTEM.format(
            scope=SCOPE_TEXT[grammar.strictness],
            tone=TONE_TEXT[grammar.tone],
            variant=VARIANT_TEXT[grammar.english_variant],
            keep_words=KEEP_WORDS.format(words=words) if words else "",
        )
        return [
            ChatTurn(MessageRole.SYSTEM, system),
            ChatTurn(MessageRole.USER, GRAMMAR_USER.format(text=text)),
        ]

    @staticmethod
    def grammar_explain(corrected: str, changes: list[tuple[str, str]]) -> list[ChatTurn]:
        """Messages that ask why each change (original, suggestion) was made, as JSON."""
        numbered = "\n".join(
            f'{n}. "{original}" -> "{suggestion}"'
            for n, (original, suggestion) in enumerate(changes, start=1)
        )
        user = GRAMMAR_EXPLAIN_USER.format(corrected=corrected, changes=numbered)
        return [
            ChatTurn(MessageRole.SYSTEM, GRAMMAR_EXPLAIN_SYSTEM),
            ChatTurn(MessageRole.USER, user),
        ]

    def rewrite(self, text: str, grammar: GrammarSettings) -> list[ChatTurn]:
        """Messages that ask for fluent, standard and professional versions, as JSON."""
        words = ", ".join(grammar.dictionary)
        system = REWRITE_SYSTEM.format(
            variant=VARIANT_TEXT[grammar.english_variant],
            keep_words=KEEP_WORDS.format(words=words) if words else "",
            styles="\n".join(REWRITE_STYLE_TEXT.values()),
        )
        return [
            ChatTurn(MessageRole.SYSTEM, system),
            ChatTurn(MessageRole.USER, REWRITE_USER.format(text=text)),
        ]

    def follow_ups(self, question: str, answer: str, *, document: bool) -> list[ChatTurn]:
        """Messages that ask for 3 follow-up questions as JSON."""
        system = FOLLOW_UPS_SYSTEM.format(scope=FOLLOW_UPS_SCOPE[document])
        limit = FOLLOW_UP_SOURCE_MAX_CHARS
        user = FOLLOW_UPS_USER.format(question=question[:limit], answer=answer[:limit])
        return [ChatTurn(MessageRole.SYSTEM, system), ChatTurn(MessageRole.USER, user)]

    def read_picture(self, png: bytes) -> list[ChatTurn]:
        """Messages that ask a vision model to copy and describe one picture."""
        return [ChatTurn(MessageRole.USER, VISION_PROMPT, images=(png,))]

    def title(self, first_message: str) -> list[ChatTurn]:
        """Messages that ask for a short conversation title."""
        user_text = TITLE_USER.format(message=first_message[:TITLE_SOURCE_MAX_CHARS])
        return [ChatTurn(MessageRole.SYSTEM, TITLE_SYSTEM), ChatTurn(MessageRole.USER, user_text)]

    def _scenario(self, mode: ChatMode, learning: LearningSettings) -> tuple[str, str, str]:
        heading, rule = MODE_SCENARIOS[mode]
        if not learning.always_scenario:
            rule += OPTIONAL_SCENARIO_RULE
        if learning.answer_language == AnswerLanguage.SCENARIO_FILIPINO:
            rule += TAGALOG_SCENARIO_RULE
        return (
            SCENARIO_EMOJI,
            heading,
            SCENARIO_TEXT.format(theme=self._theme_text(learning), rule=rule),
        )

    @staticmethod
    def _reminders(learning: LearningSettings) -> str:
        """Language and length again next to the question, where a small model still sees them."""
        language = LANGUAGE_REMINDER.get(learning.answer_language, "")
        return language + LENGTH_REMINDER.get(learning.length, "")

    @staticmethod
    def _section(emoji: str, heading: str, text: str, with_emoji: bool) -> str:
        return SECTION.format(heading=f"{emoji} {heading}" if with_emoji else heading, text=text)

    @staticmethod
    def _theme_text(learning: LearningSettings) -> str:
        custom = learning.custom_theme.strip()
        if learning.theme == ScenarioTheme.CUSTOM and custom:
            return custom
        return THEME_TEXT.get(learning.theme, THEME_TEXT[ScenarioTheme.AUTO])
