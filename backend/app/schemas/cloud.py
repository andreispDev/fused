"""Request/response shapes for the Anthropic API key (/api/cloud-key)."""

from pydantic import BaseModel, ConfigDict, Field


class CloudKeyStatus(BaseModel):
    """Whether a key is saved. The key itself is never sent back, only its last characters."""

    saved: bool
    ending: str | None = None


class SaveCloudKey(BaseModel):
    """The key the user pasted in Settings."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    api_key: str = Field(min_length=20, max_length=300, pattern=r"^\S+$")
