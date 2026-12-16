"""Read token counts and timings from Ollama's last reply chunk."""

from typing import Any

from app.core.constants import NANOSECONDS_PER_MS
from app.domain.enums import UsageKind
from app.domain.models import utc_now
from app.domain.stats import GenerationStats


def _ms(chunk: dict[str, Any], key: str) -> int:
    return int(chunk.get(key, 0)) // NANOSECONDS_PER_MS


def stats_of(chunk: dict[str, Any], kind: UsageKind, model: str) -> GenerationStats:
    """The cost of one call, from the reply that has "done": true."""
    return GenerationStats(
        kind=kind,
        model=str(chunk.get("model") or model),
        prompt_tokens=int(chunk.get("prompt_eval_count", 0)),
        output_tokens=int(chunk.get("eval_count", 0)),
        eval_ms=_ms(chunk, "eval_duration"),
        total_ms=_ms(chunk, "total_duration"),
        created_at=utc_now(),
    )
