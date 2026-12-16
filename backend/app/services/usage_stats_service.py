"""Dashboard usage: what the app stores and what the models have done."""

from collections import Counter
from collections.abc import Callable
from dataclasses import asdict
from datetime import date, datetime, time, timedelta

from app.core.constants import DASHBOARD_DAYS
from app.domain.enums import UsageKind
from app.domain.interfaces import AppStatsReader, UsageReader
from app.domain.stats import ModelUsage
from app.schemas.dashboard import DayCountOut, ModelUsageOut, UsageOut

MS_PER_SECOND = 1000


def tokens_per_second(usage: ModelUsage) -> float | None:
    """Writing speed: output tokens over the time spent writing them."""
    if usage.eval_ms <= 0:
        return None
    return round(usage.output_tokens / (usage.eval_ms / MS_PER_SECOND), 1)


class UsageStatsService:
    """Counts, questions per day and per-model totals."""

    def __init__(
        self, stats: AppStatsReader, usage: UsageReader, today: Callable[[], date]
    ) -> None:
        self._stats = stats
        self._usage = usage
        self._today = today

    def usage(self) -> UsageOut:
        """Everything the Usage part of the dashboard shows."""
        models = [
            ModelUsageOut(
                model=m.model,
                calls=m.calls,
                prompt_tokens=m.prompt_tokens,
                output_tokens=m.output_tokens,
                tokens_per_second=tokens_per_second(m),
            )
            for m in self._usage.by_model()
        ]
        return UsageOut(
            **asdict(self._stats.counts()),
            grammar_checks=self._usage.count(UsageKind.GRAMMAR),
            questions_per_day=self._questions_per_day(),
            models=models,
        )

    def _questions_per_day(self) -> list[DayCountOut]:
        """The last DASHBOARD_DAYS local days, oldest first, with zeros for quiet days."""
        days = [self._today() - timedelta(days=n) for n in reversed(range(DASHBOARD_DAYS))]
        since = datetime.combine(days[0], time.min).astimezone()  # local midnight
        per_day = Counter(t.astimezone().date() for t in self._stats.question_times(since))
        return [DayCountOut(day=day, count=per_day[day]) for day in days]
