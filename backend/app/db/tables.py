"""SQLite tables (SQLModel). Only repositories use these."""

from datetime import datetime

from sqlmodel import Field, SQLModel


class ConversationRow(SQLModel, table=True):
    """A saved chat."""

    __tablename__ = "conversation"

    id: str = Field(primary_key=True)
    title: str
    active_file_id: str | None = Field(default=None)
    created_at: datetime
    updated_at: datetime = Field(index=True)


class MessageRow(SQLModel, table=True):
    """One message of a conversation."""

    __tablename__ = "message"

    id: str = Field(primary_key=True)
    conversation_id: str = Field(foreign_key="conversation.id", index=True)
    role: str
    content: str
    mode: str
    sources_json: str | None = Field(default=None)
    created_at: datetime = Field(index=True)


class SettingRow(SQLModel, table=True):
    """One settings group, stored as JSON text."""

    __tablename__ = "setting"

    key: str = Field(primary_key=True)
    value: str
