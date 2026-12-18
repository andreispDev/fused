"""GrammarExplainer: the "why" of each fix, from one JSON call after the check."""

import json
from typing import cast

from app.core.constants import GRAMMAR_UNEXPLAINED_REASON
from app.core.errors import OllamaUnavailable
from app.prompts.builder import PromptBuilder
from app.schemas.grammar import GrammarChangeIn, GrammarExplainIn, GrammarExplainOut
from app.schemas.settings import UserSettings
from app.services.grammar_explainer import GrammarExplainer, fit_reasons
from app.services.lru_cache import LruCache
from app.services.settings_service import SettingsService
from tests.fakes.fake_llm import FakeLLM

BODY = GrammarExplainIn(
    corrected="She went to school yesterday.",
    changes=[
        GrammarChangeIn(original="she go", suggestion="She went"),
        GrammarChangeIn(original="yesterday", suggestion="yesterday."),
    ],
)


class _Settings:
    def get(self) -> UserSettings:
        return UserSettings()


def make(llm: FakeLLM) -> GrammarExplainer:
    cache: LruCache[GrammarExplainOut] = LruCache(10)
    return GrammarExplainer(llm, cast(SettingsService, _Settings()), PromptBuilder(), cache)


async def test_one_reason_per_change_from_a_json_call() -> None:
    llm = FakeLLM(
        completion=json.dumps({"reasons": ["Use went for the past.", "End with a period."]})
    )

    out = await make(llm).explain(BODY)

    assert out.reasons == ["Use went for the past.", "End with a period."]
    [(messages, options)] = llm.complete_calls
    assert options.json_mode and options.temperature == 0.0
    assert '1. "she go" -> "She went"' in messages[-1].content


async def test_a_failed_call_gives_the_plain_fallback_and_is_not_cached() -> None:
    llm = FakeLLM(error=OllamaUnavailable())
    explainer = make(llm)

    out = await explainer.explain(BODY)
    await explainer.explain(BODY)

    assert out.reasons == [GRAMMAR_UNEXPLAINED_REASON] * 2
    assert len(llm.complete_calls) == 2


async def test_the_same_fixes_are_explained_from_the_cache() -> None:
    llm = FakeLLM(completion=json.dumps({"reasons": ["A.", "B."]}))
    explainer = make(llm)

    await explainer.explain(BODY)
    await explainer.explain(BODY)

    assert len(llm.complete_calls) == 1


def test_missing_blank_and_extra_reasons_are_fitted_to_the_changes() -> None:
    fallback = GRAMMAR_UNEXPLAINED_REASON
    assert fit_reasons(["A.", " "], 3) == ["A.", fallback, fallback]
    assert fit_reasons(["A.", "B.", "C."], 2) == ["A.", "B."]
