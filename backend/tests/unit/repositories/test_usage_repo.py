"""Model calls are added up per model; writing speed comes from output tokens over time."""

from app.db.engine import SessionFactory
from app.domain.enums import UsageKind
from app.domain.models import utc_now
from app.domain.stats import GenerationStats, ModelUsage
from app.repositories.usage_repo import SqlUsageRepository
from app.services.usage_stats_service import tokens_per_second


def call(kind: UsageKind, model: str, output_tokens: int, eval_ms: int) -> GenerationStats:
    return GenerationStats(kind, model, 10, output_tokens, eval_ms, eval_ms, utc_now())


def test_totals_per_model_most_used_first(sessions: SessionFactory) -> None:
    repo = SqlUsageRepository(sessions)
    repo.record(call(UsageKind.ANSWER, "big", 50, 2000))
    repo.record(call(UsageKind.GRAMMAR, "small", 30, 1000))
    repo.record(call(UsageKind.GRAMMAR, "small", 10, 500))

    assert repo.by_model() == [
        ModelUsage("small", 2, 20, 40, 1500),
        ModelUsage("big", 1, 10, 50, 2000),
    ]
    assert repo.count(UsageKind.GRAMMAR) == 2
    assert repo.count(UsageKind.HELPER) == 0


def test_speed_is_none_before_any_output() -> None:
    assert tokens_per_second(ModelUsage("m", 1, 10, 0, 0)) is None
    assert tokens_per_second(ModelUsage("m", 1, 10, 80, 3000)) == 26.7
