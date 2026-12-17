"""Is a message a statement worth remembering, or a question or request? (no model call)"""

import re

# Questions and requests: "what can James do?", "explain...", "write a letter...". Filipino too.
_ASKS = re.compile(
    r"^\W*(?:what|who|whom|whose|which|when|where|why|how|can|could|would|will|should|shall"
    r"|do|does|did|is|are|am|was|were|have|has|may|might|explain|summari[sz]e|tell|list|show"
    r"|give|write|make|create|draft|translate|define|describe|compare|help|please|check|find"
    r"|ano|sino|saan|kailan|bakit|paano|ilan|pwede|puwede)\b",
    re.IGNORECASE,
)
_REMEMBER = re.compile(
    r"\b(?:remember|don'?t forget|keep in mind|note that|forget|tandaan|kalimutan)\b", re.IGNORECASE
)
_MIN_WORDS = 3


def is_statement(message: str) -> bool:
    """True for "James Yap is my friend", "remember that..."; False for questions and requests."""
    text = message.strip()
    if _REMEMBER.search(text):
        return True
    if len(text.split()) < _MIN_WORDS or text.endswith("?"):
        return False
    return _ASKS.match(text) is None
