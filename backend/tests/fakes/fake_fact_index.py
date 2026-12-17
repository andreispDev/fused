"""Fake FactIndex: keeps vectors in a dict and ranks them by cosine similarity."""

import math
from collections.abc import Sequence


def _cosine(a: list[float], b: list[float]) -> float:
    norm = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))
    return sum(x * y for x, y in zip(a, b, strict=False)) / norm if norm else 0.0


class FakeFactIndex:
    """Implements the FactIndex protocol in memory."""

    def __init__(self) -> None:
        self.vectors: dict[str, tuple[str, list[float]]] = {}

    async def add(self, fact_id: str, project_id: str, vector: list[float]) -> None:
        """Store (or replace) a fact's vector."""
        self.vectors[fact_id] = (project_id, vector)

    async def search(
        self, project_id: str, vector: list[float], top_k: int
    ) -> list[tuple[str, float]]:
        """The project's facts, closest first."""
        scored = [
            (fact_id, _cosine(vector, stored))
            for fact_id, (owner, stored) in self.vectors.items()
            if owner == project_id
        ]
        return sorted(scored, key=lambda pair: pair[1], reverse=True)[:top_k]

    async def delete(self, fact_ids: Sequence[str]) -> None:
        """Forget these vectors."""
        for fact_id in fact_ids:
            self.vectors.pop(fact_id, None)
