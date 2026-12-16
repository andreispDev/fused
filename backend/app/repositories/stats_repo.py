"""Counts of what the app stores, for the dashboard."""

from datetime import UTC, datetime

from sqlalchemy import func
from sqlmodel import SQLModel, col, select

from app.db.engine import SessionFactory
from app.db.tables import ConversationRow, FileRow, FolderRow, MessageRow
from app.domain.enums import MessageRole
from app.domain.stats import AppCounts
from app.repositories.time import as_utc


class SqlAppStatsReader:
    """Implements AppStatsReader."""

    def __init__(self, sessions: SessionFactory) -> None:
        self._sessions = sessions

    def counts(self) -> AppCounts:
        """Chats, folders, files, questions and answers."""
        return AppCounts(
            conversations=self._count(ConversationRow),
            folders=self._count(FolderRow),
            files=self._count(FileRow),
            questions=self._count_messages(MessageRole.USER),
            answers=self._count_messages(MessageRole.ASSISTANT),
        )

    def question_times(self, since: datetime) -> list[datetime]:
        """When each question since `since` was asked (UTC)."""
        since_utc = since.astimezone(UTC)
        statement = select(MessageRow.created_at).where(
            MessageRow.role == MessageRole.USER.value, col(MessageRow.created_at) >= since_utc
        )
        with self._sessions() as session:
            return [as_utc(created) for created in session.exec(statement).all()]

    def _count(self, table: type[SQLModel]) -> int:
        with self._sessions() as session:
            return int(session.exec(select(func.count()).select_from(table)).one())

    def _count_messages(self, role: MessageRole) -> int:
        statement = select(func.count()).where(MessageRow.role == role.value)
        with self._sessions() as session:
            return int(session.exec(statement).one())
