"""RewriteService: three better versions of English text, from one JSON call."""

import json
from typing import cast

from app.domain.enums import RewriteStyle
from app.prompts.builder import PromptBuilder
from app.schemas.grammar import RewritesOut
from app.schemas.settings import GrammarSettings, UserSettings
from app.services.lru_cache import LruCache
from app.services.rewrite_service import RewriteService, clean_rewrites
from app.services.settings_service import SettingsService
from tests.fakes.fake_language_detector import FakeLanguageDetector
from tests.fakes.fake_llm import FakeLLM

TEXT = "i want ask about meeting"
REPLY = json.dumps(
    {
        "fluent": "Can I ask about the meeting?",
        "standard": "I want to ask about the meeting.",
        "professional": "I would like to ask about the meeting.",
    }
)


class _Settings:
    def __init__(self, settings: UserSettings | None = None) -> None:
        self.value = settings or UserSettings()

    def get(self) -> UserSettings:
        return self.value


def make(
    llm: FakeLLM, *, language: str = "en", settings: UserSettings | None = None
) -> RewriteService:
    detector = FakeLanguageDetector(code=language)
    cache: LruCache[RewritesOut] = LruCache(10)
    stub = cast(SettingsService, _Settings(settings))
    return RewriteService(detector, llm, stub, PromptBuilder(), cache)


async def test_returns_the_three_styles_in_order_and_asks_for_json() -> None:
    llm = FakeLLM(completion=REPLY)

    out = await make(llm).rewrite(TEXT)

    assert out.enabled
    assert [r.style for r in out.rewrites] == list(RewriteStyle)
    assert out.rewrites[2].text == "I would like to ask about the meeting."
    [(messages, options)] = llm.complete_calls
    assert options.json_mode
    assert "professional" in messages[0].content and TEXT in messages[1].content


async def test_same_text_is_answered_from_the_cache() -> None:
    llm = FakeLLM(completion=REPLY)
    service = make(llm)

    await service.rewrite(TEXT)
    await service.rewrite(TEXT)

    assert len(llm.complete_calls) == 1


async def test_not_english_or_grammar_off_is_disabled_without_calling_the_model() -> None:
    llm = FakeLLM(completion=REPLY)
    off = UserSettings(grammar=GrammarSettings(enabled=False))

    assert not (await make(llm, language="tl").rewrite("Kumain na ako ng kanin")).enabled
    assert not (await make(llm, settings=off).rewrite(TEXT)).enabled
    assert llm.complete_calls == []


async def test_a_reply_that_is_not_json_shows_no_rewrites() -> None:
    llm = FakeLLM(completion="Sure! Here are three versions...")

    out = await make(llm).rewrite(TEXT)

    assert out.enabled and out.rewrites == []


def test_clean_rewrites_drops_blanks_repeats_and_the_users_own_words() -> None:
    raw = json.dumps(
        {"fluent": "I want ask about meeting", "standard": "Same.", "professional": "Same."}
    )

    assert [r.text for r in clean_rewrites(raw, TEXT)] == ["Same."]
    assert clean_rewrites("{oops", TEXT) == []


def test_a_punctuation_fix_counts_as_a_real_rewrite() -> None:
    raw = json.dumps({"standard": "I want ask about meeting."})

    assert len(clean_rewrites(raw, TEXT)) == 1
