from app.core.errors import GrammarReplyInvalid
from app.db.engine import SessionFactory
from app.domain.models import GrammarResult, GrammarSuggestion
from app.prompts.builder import PromptBuilder
from app.repositories.settings_repo import SqlSettingsRepository
from app.schemas.grammar import GrammarCheckOut
from app.services.grammar_service import GrammarService
from app.services.lru_cache import LruCache
from app.services.settings_service import SettingsService
from tests.fakes.fake_grammar_checker import FakeGrammarChecker
from tests.fakes.fake_language_detector import FakeLanguageDetector

TEXT = "she go to school yesterday"
FIXED = GrammarResult(
    "She went to school yesterday.",
    [GrammarSuggestion("she go", "She went", "Use the past tense.")],
)


def make(
    sessions: SessionFactory,
    checker: FakeGrammarChecker,
    detector: FakeLanguageDetector | None = None,
) -> tuple[GrammarService, SettingsService]:
    settings = SettingsService(SqlSettingsRepository(sessions))
    service = GrammarService(
        detector or FakeLanguageDetector(), checker, settings, PromptBuilder(), LruCache(10)
    )
    return service, settings


async def test_english_text_gets_located_fixes_from_a_json_call_at_temperature_0(
    sessions: SessionFactory,
) -> None:
    checker = FakeGrammarChecker(FIXED)
    service, _ = make(sessions, checker)

    result = await service.check(TEXT)

    assert result.enabled and result.corrected == "She went to school yesterday."
    [tense, period] = result.issues
    assert (tense.original, tense.suggestion, tense.start, tense.end) == (
        "she go",
        "She went",
        0,
        6,
    )
    assert (period.original, period.suggestion) == ("yesterday", "yesterday.")  # not listed
    [(messages, options)] = checker.calls
    assert options.json_mode and options.temperature == 0.0
    assert TEXT in messages[-1].content


async def test_confident_non_english_turns_the_pane_off_without_the_model(
    sessions: SessionFactory,
) -> None:
    checker = FakeGrammarChecker(FIXED)
    service, _ = make(sessions, checker, FakeLanguageDetector("tl", 0.92))

    assert await service.check("Kumain na ako ng almusal") == GrammarCheckOut(
        enabled=False, language="tl"
    )
    assert checker.calls == []


async def test_unsure_detection_is_checked_as_english(sessions: SessionFactory) -> None:
    checker = FakeGrammarChecker(FIXED)
    service, _ = make(sessions, checker, FakeLanguageDetector("es", 0.2))

    assert (await service.check("I has a apple")).enabled
    assert len(checker.calls) == 1


async def test_short_text_is_not_checked_yet(sessions: SessionFactory) -> None:
    detector = FakeLanguageDetector()
    checker = FakeGrammarChecker(FIXED)
    service, _ = make(sessions, checker, detector)

    assert await service.check("she go") == GrammarCheckOut(enabled=True)
    assert detector.calls == []
    assert checker.calls == []


async def test_turned_off_in_settings(sessions: SessionFactory) -> None:
    checker = FakeGrammarChecker(FIXED)
    service, settings = make(sessions, checker)
    settings.update({"grammar": {"enabled": False}})

    assert await service.check(TEXT) == GrammarCheckOut(enabled=False)


async def test_an_invalid_reply_is_retried_once(sessions: SessionFactory) -> None:
    checker = FakeGrammarChecker(GrammarReplyInvalid(), FIXED)
    service, _ = make(sessions, checker)

    assert len((await service.check(TEXT)).issues) == 2
    assert len(checker.calls) == 2


async def test_two_invalid_replies_give_no_issues_and_are_not_cached(
    sessions: SessionFactory,
) -> None:
    checker = FakeGrammarChecker(GrammarReplyInvalid())
    service, _ = make(sessions, checker)

    assert (await service.check(TEXT)).issues == []
    await service.check(TEXT)
    assert len(checker.calls) == 4


async def test_the_same_text_is_answered_from_the_cache(sessions: SessionFactory) -> None:
    checker = FakeGrammarChecker(FIXED)
    service, _ = make(sessions, checker)

    first = await service.check(TEXT)
    assert await service.check(TEXT) == first
    assert len(checker.calls) == 1


async def test_personal_dictionary_words_are_kept_and_named_in_the_prompt(
    sessions: SessionFactory,
) -> None:
    text = "i play mlbb with friends"
    checker = FakeGrammarChecker(GrammarResult("I play MLBB with friends.", []))
    service, settings = make(sessions, checker)
    settings.update({"grammar": {"dictionary": ["mlbb"]}})

    result = await service.check(text)

    assert [(i.original, i.suggestion) for i in result.issues] == [
        ("i", "I"),
        ("friends", "friends."),
    ]
    [(messages, _)] = checker.calls
    assert "mlbb" in messages[0].content


async def test_reasons_can_be_turned_off_and_a_grammar_model_chosen(
    sessions: SessionFactory,
) -> None:
    checker = FakeGrammarChecker(FIXED)
    service, settings = make(sessions, checker)
    settings.update({"grammar": {"explain": False}, "model": {"grammar_model": "small:1b"}})

    result = await service.check(TEXT)

    assert result.issues and all(issue.reason == "" for issue in result.issues)
    [(_, options)] = checker.calls
    assert options.model == "small:1b"
