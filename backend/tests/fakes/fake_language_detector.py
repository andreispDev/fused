"""Fake LanguageDetector: always returns the scripted language."""

from app.domain.models import DetectedLanguage


class FakeLanguageDetector:
    """Implements LanguageDetector."""

    def __init__(self, code: str = "en", confidence: float = 0.9) -> None:
        self.result = DetectedLanguage(code, confidence)
        self.calls: list[str] = []

    def detect(self, text: str) -> DetectedLanguage:
        """The scripted language."""
        self.calls.append(text)
        return self.result
