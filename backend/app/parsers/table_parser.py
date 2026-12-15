"""CSV / XLSX → one Page per 50 rows, each rendered as a Markdown table with its header."""

import zipfile
from pathlib import Path

import pandas as pd

from app.core.constants import TABLE_ROWS_PER_PAGE, UNREADABLE_FILE_MESSAGE
from app.core.errors import FileUnreadable
from app.domain.models import Page
from app.parsers.base import non_empty_pages


def _cell(value: object) -> str:
    return str(value).replace("|", "\\|").replace("\n", " ").strip()


def _markdown_rows(cells: list[list[str]]) -> list[str]:
    return ["| " + " | ".join(row) + " |" for row in cells]


def markdown_table(header: list[str], rows: list[list[str]]) -> str:
    """A GitHub-style Markdown table."""
    divider = ["---"] * len(header)
    return "\n".join(_markdown_rows([header, divider, *rows]))


def _table_pages(frame: pd.DataFrame, title: str) -> list[str]:
    """Split one sheet into batches; every batch repeats the header so it stands alone."""
    header = [_cell(name) for name in frame.columns]
    rows = [[_cell(value) for value in row] for row in frame.itertuples(index=False)]
    batches = [rows[i : i + TABLE_ROWS_PER_PAGE] for i in range(0, len(rows), TABLE_ROWS_PER_PAGE)]
    prefix = f"{title}\n\n" if title else ""
    return [prefix + markdown_table(header, batch) for batch in batches]


def _read_sheets(path: str) -> dict[str, pd.DataFrame]:
    if Path(path).suffix.lower() == ".csv":
        frame = pd.read_csv(path, dtype=str, keep_default_na=False, encoding="utf-8-sig")
        return {"": frame}
    sheets: dict[str, pd.DataFrame] = pd.read_excel(
        path, sheet_name=None, dtype=str, keep_default_na=False
    )
    return {f"Sheet: {name}": frame for name, frame in sheets.items()}


class TableParser:
    """Spreadsheets: rows become Markdown text so they can be searched and quoted."""

    extensions: tuple[str, ...] = (".csv", ".xlsx")

    def parse(self, path: str) -> list[Page]:
        """One page per batch of rows, across all sheets."""
        try:
            sheets = _read_sheets(path)
        except (pd.errors.ParserError, pd.errors.EmptyDataError, UnicodeDecodeError) as exc:
            raise FileUnreadable(UNREADABLE_FILE_MESSAGE) from exc
        except (zipfile.BadZipFile, ValueError, KeyError) as exc:
            raise FileUnreadable(UNREADABLE_FILE_MESSAGE) from exc
        texts = [text for title, frame in sheets.items() for text in _table_pages(frame, title)]
        return non_empty_pages(texts)
