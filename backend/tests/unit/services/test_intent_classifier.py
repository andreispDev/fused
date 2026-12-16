import pytest

from app.domain.enums import DocumentTask
from app.services.intent_classifier import detect_task


@pytest.mark.parametrize(
    ("text", "task"),
    [
        ("Summarize this document", DocumentTask.SUMMARY),
        ("Can you summarise the file?", DocumentTask.SUMMARY),
        ("give me an overview", DocumentTask.SUMMARY),
        ("tl;dr", DocumentTask.SUMMARY),
        ("TLDR please", DocumentTask.SUMMARY),
        ("List the key points of this document", DocumentTask.KEY_POINTS),
        ("What is the main idea?", DocumentTask.KEY_POINTS),
        ("summarize the key points", DocumentTask.KEY_POINTS),
        ("Extract the tables from this document", DocumentTask.TABLES),
        ("show me all tables", DocumentTask.TABLES),
        ("What is this pdf about?", DocumentTask.SUMMARY),
        ("what's it about", DocumentTask.SUMMARY),
        ("told me what this app about?", DocumentTask.SUMMARY),
        ("tell me about this pdf", DocumentTask.SUMMARY),
        ("Can you tell me about the document?", DocumentTask.SUMMARY),
        ("Describe this file.", DocumentTask.SUMMARY),
        ("explain the pdf", DocumentTask.SUMMARY),
    ],
)
def test_detects_whole_document_jobs(text: str, task: DocumentTask) -> None:
    assert detect_task(text) == task


@pytest.mark.parametrize(
    "text",
    [
        "When does the museum open?",
        "What is on the table on page 3?",
        "What does the letter say about React?",
        "Tell me about the salary",
        "Explain the second paragraph",
        "",
        "In the summary section on page 3, what does the author say about the river and why?",
    ],
)
def test_questions_are_not_jobs(text: str) -> None:
    assert detect_task(text) is None
