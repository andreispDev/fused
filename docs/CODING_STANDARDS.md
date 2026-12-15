# Coding Standards — Train of Thoughts

How we write code: **KISS, DRY and SOLID**, applied to this project.
The goal is code a beginner can read, and a structure that grows without rewrites.

> Think of the codebase like a **basketball team**. Every player has one position (Single
> Responsibility). The coach calls plays by name, not by player (Dependency Inversion), so you can
> sub in a new player without changing the playbook (Open/Closed + Liskov). Nobody runs a play that
> nobody asked for (KISS), and the team uses one shared playbook instead of each player writing their own (DRY).

---

## 1. Layers: who does what

| Layer | Folder | Job | May import |
|---|---|---|---|
| Routes | `api/routes/` | Read the HTTP request, call one service, return a response | `services`, `schemas`, `core.container` |
| Services | `services/` | Business logic (one use case per class) | `domain`, `prompts`, `schemas`, `core.errors/constants` |
| Domain | `domain/` | Data shapes + interfaces (Protocols) | nothing from the app |
| Providers | `providers/` | Talk to Ollama, Chroma, lingua | `domain`, `core` |
| Parsers | `parsers/` | Turn a file into `Page`s | `domain`, `core` |
| Repositories | `repositories/` | Read/write SQLite | `db`, `domain` |
| Prompts | `prompts/` | Prompt text + `PromptBuilder` | `domain.enums`, `schemas.settings` |
| Container | `core/container.py` | Create concrete objects and wire them together | everything |

A request flows: **Route → Service → (Interface ← Provider / Repository)**.

---

## 2. SOLID with project examples

### S: Single Responsibility
Each class has one reason to change.

```python
# ❌ One class doing everything: HTTP, parsing, embedding, DB
class FileManager:
    async def upload(self, request): ...   # reads HTTP, parses PDF, calls Ollama, writes SQL

# ✅ Split by responsibility
# api/routes/files.py       → HTTP only
# services/ingestion_service.py → orchestrates the steps
# parsers/pdf_parser.py     → PDF → pages
# services/text_chunker.py  → pages → chunks
# providers/ollama/embedder.py → text → vectors
# repositories/file_repo.py → File rows
```

### O: Open/Closed (parser registry)
Add a new file type by **adding** a class. No existing code changes.

```python
# parsers/base.py
from typing import Protocol
from app.domain.models import Page

class FileParser(Protocol):
    extensions: tuple[str, ...]
    def parse(self, path: str) -> list[Page]: ...

# parsers/registry.py
class ParserRegistry:
    """Finds the right parser for a file extension."""

    def __init__(self, parsers: list[FileParser]) -> None:
        self._by_ext = {ext: p for p in parsers for ext in p.extensions}

    def for_file(self, filename: str) -> FileParser:
        ext = Path(filename).suffix.lower()
        if ext not in self._by_ext:
            raise UnsupportedFileType(ext)
        return self._by_ext[ext]

    @property
    def supported(self) -> list[str]:
        return sorted(self._by_ext)

# core/container.py: the only place that lists parsers
parser_registry = ParserRegistry([PdfParser(), DocxParser(), TextParser(), TableParser()])
```
Adding EPUB later = create `epub_parser.py` and add it to the list. That's it.

The same idea applies to **scenario themes** and **explanation levels**: they are dictionaries in
`prompts/answer_style.py`, so a new theme is one new entry, not a new `if`.

### L: Liskov Substitution
Any implementation must work wherever the interface is used.
The `FakeLLM` in tests and `OllamaLLM` must both:
- return an `AsyncIterator[str]` from `stream()`
- raise `OllamaUnavailable` (not `httpx.ConnectError`) when the backend is down

Providers **translate** low-level errors into domain errors so callers never see tool-specific exceptions.

### I: Interface Segregation
Small, focused interfaces. A service only depends on what it uses.

```python
# domain/interfaces.py
class LLM(Protocol):
    def stream(self, messages: list[ChatTurn], *, model: str, temperature: float) -> AsyncIterator[str]: ...
    async def complete(self, messages: list[ChatTurn], *, model: str, temperature: float,
                       json_mode: bool = False) -> str: ...

class Embedder(Protocol):
    async def embed(self, texts: list[str]) -> list[list[float]]: ...

class VectorStore(Protocol):
    async def add(self, file_id: str, chunks: list[Chunk], vectors: list[list[float]]) -> None: ...
    async def search(self, file_id: str, vector: list[float], top_k: int) -> list[ScoredChunk]: ...
    async def delete_file(self, file_id: str) -> None: ...

class LanguageDetector(Protocol):
    def detect(self, text: str) -> DetectedLanguage: ...

class GrammarChecker(Protocol):
    async def check(self, text: str, options: GrammarOptions) -> GrammarResult: ...
```
`GrammarService` needs `LanguageDetector` + `GrammarChecker`, and knows nothing about embeddings.

### D: Dependency Inversion
Services receive interfaces through the constructor. Only the container knows the real classes.

```python
# services/document_answerer.py
class DocumentAnswerer:
    """Answers a question using only the chunks of one file."""

    def __init__(self, embedder: Embedder, store: VectorStore, llm: LLM, prompts: PromptBuilder) -> None:
        self._embedder = embedder
        self._store = store
        self._llm = llm
        self._prompts = prompts

    async def answer(self, question: str, file_id: str, s: UserSettings) -> AnswerStream:
        chunks = await self._retrieve(question, file_id, s.document.top_k)
        if not self._is_relevant(chunks, s.document.threshold):
            return AnswerStream.fixed(NOT_IN_DOCUMENT)          # LLM is never called
        messages = self._prompts.document(question, chunks, s)
        tokens = self._llm.stream(messages, model=s.model.chat_model, temperature=s.model.doc_temperature)
        return AnswerStream(tokens=tokens, sources=chunks)

    async def _retrieve(self, question: str, file_id: str, top_k: int) -> list[ScoredChunk]:
        [vector] = await self._embedder.embed([question])
        return await self._store.search(file_id, vector, top_k)

    @staticmethod
    def _is_relevant(chunks: list[ScoredChunk], threshold: float) -> bool:
        return bool(chunks) and chunks[0].score >= threshold
```

```python
# core/container.py: the single wiring point
@lru_cache
def get_container() -> Container:
    cfg = EnvConfig()
    http = OllamaHttpClient(cfg.ollama_base_url)
    llm, embedder = OllamaLLM(http), OllamaEmbedder(http)
    store = ChromaVectorStore(cfg.data_dir / "chroma")
    prompts = PromptBuilder()
    return Container(
        chat=ChatService(GeneralAnswerer(llm, prompts), DocumentAnswerer(embedder, store, llm, prompts), ...),
        ...
    )

def get_chat_service() -> ChatService:            # used with FastAPI Depends
    return get_container().chat
```

```python
# api/routes/chat.py: thin route
@router.post("/chat")
async def chat(req: ChatRequest, svc: ChatService = Depends(get_chat_service)) -> EventSourceResponse:
    stream = await svc.reply(req.conversation_id, req.message)
    return sse_response(stream)
```

In tests, build the same services with fakes. No Ollama is needed:
```python
svc = DocumentAnswerer(FakeEmbedder(), FakeVectorStore(scores=[0.2]), FakeLLM(), PromptBuilder())
result = await svc.answer("Who won the World Cup?", "file-1", default_settings())
assert await result.text() == NOT_IN_DOCUMENT
assert FakeLLM.calls == 0
```

---

## 3. DRY: one source of truth

| Thing | Single home | Don't |
|---|---|---|
| Env config | `core/config.py` | read `os.environ` anywhere else |
| User settings + defaults | `schemas/settings.py` (Pydantic) | repeat defaults in the frontend; fetch them from `GET /api/settings` |
| Prompt text | `prompts/` | write prompt strings in services |
| Fixed strings and limits | `core/constants.py` | hard-code `"This information is not in the document."` twice |
| SSE formatting | `api/sse.py` | build `data: ...\n\n` by hand in routes |
| SSE parsing | `frontend/src/shared/lib/sse.ts` | parse streams inside each hook |
| HTTP calls | `shared/lib/http.ts` (base URL, JSON, errors) | call `fetch` directly in components |
| DB CRUD | `repositories/base.py` `BaseRepository[T]` | copy get/list/delete into each repo |
| Ollama HTTP + error mapping | `providers/ollama/http_client.py` | repeat `httpx` setup in `llm.py` and `embedder.py` |
| UI primitives | `shared/components/` (Button, Toggle, Select, Slider) | restyle a button in every feature |

**Rule of three:** duplicate once if needed; on the third copy, extract it.
Don't create a "utils" dumping ground. Name helpers by what they do (`text_chunker.py`, `sse.py`).

---

## 4. KISS: keep it simple

- **Limits:** function ≤ 30 lines, file ≤ 200 lines, class ≤ 7 public methods, ≤ 3 nesting levels,
  ≤ 4 parameters (group more into a dataclass).
- **Early returns** instead of nested `if/else`.
- **No speculative features.** Build what the current phase needs. Interfaces only where something
  really varies or must be faked in tests (LLM, Embedder, VectorStore, Parser, LanguageDetector, GrammarChecker).
  Don't add interfaces for things with one obvious implementation (e.g. `TextChunker`).
- **Plain data:** dataclasses and Pydantic models, not dicts passed around.
- **Readable names:** `relevance_threshold`, not `thr`; `is_english`, not `flag`.
- **Boring tech:** SQLite, Chroma embedded, FastAPI. No queues, microservices or Docker for v1.

```python
# ❌ Nested and unclear
def handle(t):
    if t:
        r = det.detect(t)
        if r:
            if r.lang == "en":
                if r.conf > 0.7:
                    return chk(t)
    return None

# ✅ Flat and named
async def check(self, text: str, options: GrammarOptions) -> GrammarResponse:
    if len(text.split()) < MIN_GRAMMAR_WORDS:
        return GrammarResponse.idle()
    language = self._detector.detect(text)
    if not language.is_english(min_confidence=options.min_confidence):
        return GrammarResponse.disabled(language.code)
    return await self._checker.check(text, options)
```

---

## 5. Frontend rules

- **Feature folders:** `features/<name>/{components,hooks,api.ts,types.ts,index.ts}`.
  Import another feature only through its `index.ts`.
- **Components render; hooks think; `api.ts` fetches.**
  ```tsx
  // ✅ GrammarPane only renders what the hook returns
  export function GrammarPane({ text, onApply }: Props) {
    const { state, issues } = useGrammarCheck(text);
    if (state === "disabled") return <Banner>Grammar check works for English only.</Banner>;
    if (state === "checking") return <Spinner label="Checking…" />;
    if (issues.length === 0) return <EmptyState icon="✓" text="No issues found" />;
    return <IssueList issues={issues} onApply={onApply} />;
  }
  ```
- **State:** server data via React Query (`useQuery`/`useMutation`); UI-only state (pane width, open dialog) via one small Zustand store per concern.
- **Settings UI is data-driven (DRY + Open/Closed):** each settings tab renders from a field config:
  ```ts
  const learningFields: SettingField[] = [
    { key: "learning.level", label: "Explanation level", type: "select", options: LEVELS },
    { key: "learning.theme", label: "Scenario theme", type: "select", options: THEMES },
    { key: "learning.quiz",  label: "Check-your-understanding quiz", type: "toggle" },
  ];
  ```
  A new setting is one new line, not a new component.
- Props typed with `type Props = {...}`; no prop drilling deeper than 2 levels (use context or the store).

---

## 6. Testing standards

- Test **behavior**, not implementation. Every service has unit tests with fakes.
- Fakes live in `tests/fakes/` and implement the same Protocols (Liskov).
- One integration test per route using a test container with fakes.
- Live Ollama tests are marked `@pytest.mark.live` and never run in the default `pytest`.
- Test names describe the rule: `test_off_topic_question_returns_not_in_document_without_llm_call`.

---

## 7. Review checklist (run before marking a task done)

**KISS**
- [ ] Is this the simplest solution for the current phase?
- [ ] Functions ≤ 30 lines, files ≤ 200, nesting ≤ 3?
- [ ] Would a beginner understand each name?

**DRY**
- [ ] No copied logic appearing 3+ times?
- [ ] Prompts, constants, config and types come from their single home?

**SOLID**
- [ ] Each new class has one responsibility?
- [ ] New variants were added through registration, not `if/elif` edits?
- [ ] Services depend on `domain/interfaces.py`, not on Ollama, Chroma or FastAPI?
- [ ] Concrete classes are created only in `core/container.py`?
- [ ] Fakes still pass the same tests as real providers?

**General**
- [ ] Types pass (`mypy --strict`, `tsc --noEmit`), lint passes, tests pass
- [ ] Errors are raised as `AppError` subclasses with clear user messages
