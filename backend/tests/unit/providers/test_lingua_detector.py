import pytest

from app.core.constants import GRAMMAR_LANGUAGES, GRAMMAR_MIN_CONFIDENCE
from app.providers.language.lingua_detector import LinguaLanguageDetector

DETECTOR = LinguaLanguageDetector(GRAMMAR_LANGUAGES)


@pytest.mark.parametrize(
    ("text", "code"),
    [
        ("she go to school yesterday", "en"),
        ("Kumain na ako ng almusal kanina", "tl"),
        ("Me gusta mucho la comida", "es"),
    ],
)
def test_detects_common_languages_confidently(text: str, code: str) -> None:
    language = DETECTOR.detect(text)
    assert language.code == code
    assert language.confidence >= GRAMMAR_MIN_CONFIDENCE
