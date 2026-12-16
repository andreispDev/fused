"""LanguageDetector backed by lingua (offline, no models to download)."""

from lingua import IsoCode639_1, Language, LanguageDetectorBuilder

from app.domain.models import DetectedLanguage

UNKNOWN_CODE = "und"  # ISO 639 "undetermined"


class LinguaLanguageDetector:
    """Implements LanguageDetector for a fixed list of languages (ISO 639-1 codes)."""

    def __init__(self, codes: tuple[str, ...]) -> None:
        languages = [Language.from_iso_code_639_1(IsoCode639_1.from_str(code)) for code in codes]
        # Preloading makes the first check as fast as the others (models load once, at startup).
        self._detector = (
            LanguageDetectorBuilder.from_languages(*languages)
            .with_preloaded_language_models()
            .build()
        )

    def detect(self, text: str) -> DetectedLanguage:
        """The most likely language and how sure the detector is (0..1)."""
        values = self._detector.compute_language_confidence_values(text)
        if not values:
            return DetectedLanguage(UNKNOWN_CODE, 0.0)
        best = values[0]
        return DetectedLanguage(best.language.iso_code_639_1.name.lower(), best.value)
