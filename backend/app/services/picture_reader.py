"""Pictures → text: a vision model copies the text in each picture and describes the rest."""

from app.domain.interfaces import LLM
from app.domain.models import Page
from app.prompts.builder import PromptBuilder
from app.services.settings_service import SettingsService


class PictureReader:
    """Reads pictures one at a time (a vision model reads one picture per request best)."""

    def __init__(self, llm: LLM, prompts: PromptBuilder, settings: SettingsService) -> None:
        self._llm = llm
        self._prompts = prompts
        self._settings = settings

    async def pages(self, pictures: list[bytes]) -> list[Page]:
        """One Page per picture that has something in it, numbered like the pictures."""
        options = self._settings.get().model.vision_options()
        pages: list[Page] = []
        for number, png in enumerate(pictures, 1):
            text = await self._llm.complete(self._prompts.read_picture(png), options)
            if text.strip():
                pages.append(Page(number=number, text=text.strip()))
        return pages
