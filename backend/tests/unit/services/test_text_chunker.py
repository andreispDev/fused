"""text_chunker: chunk sizes, overlap, page numbers and numbering."""

from app.core.constants import CHARS_PER_TOKEN
from app.domain.models import Page
from app.services.text_chunker import chunk_pages, split_text


def test_short_text_is_one_chunk() -> None:
    assert split_text("One line.\nTwo lines.", max_chars=100, overlap_chars=10) == [
        "One line.\nTwo lines."
    ]


def test_chunks_respect_the_size_and_split_between_lines() -> None:
    lines = [f"Line number {i} has some words." for i in range(40)]

    chunks = split_text("\n".join(lines), max_chars=200, overlap_chars=0)

    assert len(chunks) > 1
    assert all(len(chunk) <= 200 for chunk in chunks)
    assert all(line in lines for chunk in chunks for line in chunk.split("\n"))  # lines stay whole


def test_next_chunk_starts_with_the_end_of_the_previous_one() -> None:
    text = "\n".join(f"Sentence {i} is here." for i in range(30))

    first, second, *_ = split_text(text, max_chars=120, overlap_chars=30)

    assert second.split("\n")[0] in first  # the overlap repeats the previous chunk's last words


def test_a_long_line_is_split_at_sentence_ends() -> None:
    line = " ".join(f"This is sentence {i}." for i in range(20))

    chunks = split_text(line, max_chars=80, overlap_chars=0)

    assert all(len(chunk) <= 80 for chunk in chunks)
    assert chunks[0].startswith("This is sentence 0.")
    assert all(chunk.endswith(".") for chunk in chunks)


def test_a_huge_word_is_cut_hard() -> None:
    assert split_text("x" * 250, max_chars=100, overlap_chars=0) == ["x" * 100, "x" * 100, "x" * 50]


def test_chunks_keep_their_page_and_are_numbered_across_the_file() -> None:
    long_page = "\n".join(f"Fact {i} about cells." for i in range(60))
    pages = [Page(1, "Short first page."), Page(4, long_page)]

    chunks = chunk_pages("file-1", pages, chunk_tokens=50)

    assert chunks[0].page == 1 and chunks[0].text == "Short first page."
    assert {chunk.page for chunk in chunks[1:]} == {4}
    assert [chunk.chunk_index for chunk in chunks] == list(range(len(chunks)))
    assert all(chunk.file_id == "file-1" for chunk in chunks)
    assert all(len(chunk.text) <= 50 * CHARS_PER_TOKEN for chunk in chunks)
