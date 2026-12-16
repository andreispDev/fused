"""The facts the user told about themselves, kept for every chat (sealed like chat text)."""

import json

from app.core.constants import MEMORY_FACT_MAX_CHARS, MEMORY_MAX_FACTS, USER_MEMORY_KEY_NAME
from app.domain.interfaces import SecretStore


def clean_facts(facts: list[str]) -> list[str]:
    """Trimmed, one line each, no duplicates (any case), at most MEMORY_MAX_FACTS."""
    kept: list[str] = []
    for fact in facts:
        text = " ".join(fact.split())[:MEMORY_FACT_MAX_CHARS]
        if text and text.casefold() not in {k.casefold() for k in kept}:
            kept.append(text)
    return kept[:MEMORY_MAX_FACTS]


class UserMemory:
    """A short list of facts, e.g. "The user's name is Andrei."."""

    def __init__(self, store: SecretStore) -> None:
        self._store = store

    def facts(self) -> list[str]:
        """Every remembered fact, oldest first."""
        stored = self._store.get(USER_MEMORY_KEY_NAME)
        if stored is None:
            return []
        try:
            facts = json.loads(stored)
        except ValueError:
            return []
        return [str(fact) for fact in facts] if isinstance(facts, list) else []

    def replace(self, facts: list[str]) -> list[str]:
        """Keep exactly these facts (cleaned)."""
        cleaned = clean_facts(facts)
        if cleaned:
            self._store.put(USER_MEMORY_KEY_NAME, json.dumps(cleaned, ensure_ascii=False))
        else:
            self._store.delete(USER_MEMORY_KEY_NAME)
        return cleaned

    def forget(self, index: int) -> list[str]:
        """Remove one fact by its place in the list (a wrong index changes nothing)."""
        facts = self.facts()
        if 0 <= index < len(facts):
            del facts[index]
        return self.replace(facts)

    def forget_all(self) -> list[str]:
        """Remove every fact."""
        return self.replace([])
