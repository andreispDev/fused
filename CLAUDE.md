# CLAUDE.md — Fused

Fused (formerly Train of Thoughts) is a local, offline ChatGPT-style app powered **by Ollama**, with opt-in Claude
models (Anthropic) for chat only.

- **Window 1 – AI Chat:** general Q&A. When a file is imported, it switches to
  **Document mode** and answers ONLY from that file (Q&A, summaries, extraction).
- **Window 2 – Grammar Checker:** live grammar correction of what the user types,
  shown **only when the input language is English**.

Read these before writing code:

- `docs/PROJECT_PLAN.md`: v1 (phases 0–7, done).
- `docs/PROJECT_PLAN_V2.md`: v2 (phases 8–13): what to build next, phase by phase. Don't skip ahead.
- `docs/CODING_STANDARDS.md`: how to write it (KISS, DRY, SOLID, with examples).

---

## Hard rules (never break these)

1. **Ollama by default; Claude is opt-in.** No OpenAI, HuggingFace Inference or other cloud
   LLM/embedding API. Local calls go through `backend/app/providers/ollama/`. The one exception is
   Anthropic (`backend/app/providers/anthropic/`, official `anthropic` SDK): used **only** when the
   user turns on "Allow Claude models" (`model.cloud_models`, off by default) **and** picks a
   `claude-*` chat model. `RoutingLLM` refuses Claude models while that setting is off.
   Embeddings, grammar and picture reading always stay local. The API key is stored only
   through `CloudKeyService` (sealed by the vault) and is never logged or returned in full.
2. **Document mode is strictly grounded.** If retrieval finds nothing relevant
   (best score < the relevance threshold setting), return the fixed message
   `"This information is not in the document."` **without calling the LLM**.
3. **All prompts live in `backend/app/prompts/`.** No prompt strings anywhere else.
4. **Grammar is English-only.** Non-English input returns `{ "enabled": false }`.
5. **Teaching answer style.** In default chats and the Tutor role, every non-trivial answer follows
   `ANSWER_STYLE`
   (Quick Answer → Outline → Step-by-Step → Real-Life Scenario → Key Takeaways → optional quiz),
   in plain words for slow learners. The scenario uses the user's chosen theme.
   In Document mode the scenario is labeled "Analogy (not from the document)" and adds no facts.
   Prompts are built by `PromptBuilder` from settings, never hard-coded per request.
   The Writer and Reviewer roles answer in plain format; the Reader role answers only from files.
6. **Settings drive behavior.** Every option in `PROJECT_PLAN.md` section 5b has a default and is
   validated by Pydantic. No magic numbers: read them from settings or `core/constants.py`.
7. **Everything runs offline** after models are pulled, unless the user opts in to Claude models
   (rule 1). No telemetry, no CDN fonts or scripts.
8. Don't commit `backend/data/` (uploads, Chroma, SQLite) or `.env`.

---

## Design principles (summary; details and examples are in `docs/CODING_STANDARDS.md`)

### KISS: Keep It Simple

- Pick the simplest thing that works today. No feature "for later" (YAGNI).
- Functions ≤ 30 lines, files ≤ 200 lines, ≤ 3 levels of nesting. Use early returns.
- Names say what things do: `retrieve_relevant_chunks()`, not `process()`.
- No clever one-liners, metaclasses or deep inheritance. Plain functions and small classes.

### DRY: Don't Repeat Yourself

- One source of truth for each thing: config in `core/config.py`, prompts in `prompts/`,
  API types in `schemas/` (backend) and `shared/types/` (frontend), HTTP in `shared/lib/http.ts`.
- Rule of three: when the same logic appears a **third** time, extract it. Not before (KISS wins).
- Shared helpers live in one place: `sse.py` for SSE formatting, `shared/lib/sse.ts` for SSE parsing.

### SOLID

- **S – Single Responsibility:** each module has one reason to change.
  Routes handle HTTP only → services hold the logic → repositories touch the DB → providers call external tools.
- **O – Open/Closed:** add features by adding code, not editing old code. For example, a new file type
  is a new parser class registered in `parsers/registry.py`, with no `if/elif` chains on file types.
- **L – Liskov Substitution:** every implementation of an interface is fully swappable
  (the fake LLM in tests behaves like `OllamaLLM`).
- **I – Interface Segregation:** small interfaces (`LLM`, `Embedder`, `VectorStore`, `FileParser`,
  `LanguageDetector`, `GrammarChecker`), not one big "AIService".
- **D – Dependency Inversion:** services depend on interfaces in `domain/interfaces.py`, never on
  Ollama or Chroma directly. Wiring happens only in `core/container.py`.

### Dependency direction (never break it)

```
api/routes  →  services  →  domain (interfaces, models)  ←  providers / repositories / parsers
```

- `domain/` imports nothing from the app (pure Python).
- `services/` imports `domain/`, `prompts/`, `schemas/`, never `providers/` or FastAPI.
- `api/` imports `services/` and `schemas/` only.
- `core/container.py` is the **only** place that creates concrete classes.

---

## Tech stack

| Layer                | Choice                                                                                |
| -------------------- | ------------------------------------------------------------------------------------- |
| LLM runtime          | Ollama at `http://127.0.0.1:11434`                                                    |
| Chat model (default) | `qwen3:4b-instruct` (configurable; the plain `qwen3:4b` tag is a thinking model: slow) |
| Embedding model      | `nomic-embed-text`                                                                    |
| Backend              | Python 3.11+, FastAPI, Uvicorn, `httpx` (async)                                       |
| Vector store         | ChromaDB (persistent, embedded)                                                       |
| DB                   | SQLite via SQLModel                                                                   |
| Parsing              | `pymupdf` (PDF), `python-docx` (DOCX), `pandas` + `openpyxl` (CSV/XLSX), plain TXT/MD |
| Language detection   | `lingua-language-detector`                                                            |
| Frontend             | React 18 + Vite + TypeScript + shadcn/ui components (Radix + Tailwind CSS)            |
| Frontend state       | React Query (server state) + Zustand (UI state)                                       |
| Markdown             | `react-markdown` + `remark-gfm` + `rehype-highlight`                                  |
| Quality              | `ruff`, `black`, `mypy --strict` · `eslint`, `prettier`, `tsc --noEmit`               |
| Tests                | `pytest`, `pytest-asyncio`, `respx` · `vitest`, `@testing-library/react`              |

---

## Repository layout

```
train-of-thoughts/
├── CLAUDE.md
├── docs/
│   ├── PROJECT_PLAN.md
│   └── CODING_STANDARDS.md
├── backend/
│   ├── app/
│   │   ├── main.py                    # create_app(): routers, middleware, error handlers. Nothing else.
│   │   │
│   │   ├── core/                      # app-wide plumbing
│   │   │   ├── config.py              # EnvConfig (pydantic-settings, .env)
│   │   │   ├── constants.py           # fixed values (NOT_IN_DOCUMENT, allowed extensions, ...)
│   │   │   ├── errors.py              # AppError base + OllamaUnavailable, FileTooLarge, ...
│   │   │   ├── logging.py
│   │   │   └── container.py           # DI wiring: builds providers/services, FastAPI Depends getters
│   │   │
│   │   ├── domain/                    # pure Python, no framework imports
│   │   │   ├── models.py              # dataclasses: Page, Chunk, ScoredChunk, GrammarIssue, ChatTurn
│   │   │   ├── interfaces.py          # Protocols: LLM, Embedder, VectorStore, FileParser,
│   │   │   │                          #   LanguageDetector, GrammarChecker
│   │   │   └── enums.py               # ChatMode, ExplanationLevel, ScenarioTheme, FileStatus, ...
│   │   │
│   │   ├── api/                       # HTTP layer only: validate → call service → return
│   │   │   ├── routes/  health.py chat.py files.py grammar.py conversations.py settings.py models.py
│   │   │   └── sse.py                 # one helper to format SSE events
│   │   │
│   │   ├── schemas/                   # Pydantic request/response DTOs (one file per feature)
│   │   │   └── chat.py files.py grammar.py conversations.py settings.py
│   │   │
│   │   ├── services/                  # business logic, one use case per class
│   │   │   ├── chat_service.py        # picks the mode, delegates to General/Document answerer
│   │   │   ├── general_answerer.py
│   │   │   ├── document_answerer.py   # retrieve → gate → prompt → stream
│   │   │   ├── ingestion_service.py   # parse → chunk → embed → store
│   │   │   ├── summary_service.py     # map-reduce
│   │   │   ├── grammar_service.py
│   │   │   ├── settings_service.py
│   │   │   ├── intent_classifier.py
│   │   │   └── text_chunker.py
│   │   │
│   │   ├── prompts/                   # ALL prompt text and the builder
│   │   │   ├── answer_style.py  general.py  document.py  summary.py  grammar.py
│   │   │   └── builder.py             # PromptBuilder(settings).system(mode)
│   │   │
│   │   ├── providers/                 # adapters to external tools (implement domain/interfaces)
│   │   │   ├── ollama/  http_client.py  llm.py  embedder.py  grammar_checker.py
│   │   │   ├── vectorstore/  chroma_store.py
│   │   │   └── language/  lingua_detector.py
│   │   │
│   │   ├── parsers/                   # Open/Closed: add a file type = add a class
│   │   │   ├── base.py  registry.py
│   │   │   └── pdf_parser.py  docx_parser.py  text_parser.py  table_parser.py
│   │   │
│   │   ├── repositories/              # the only code that touches SQL
│   │   │   ├── base.py                # generic BaseRepository[T] (get, list, add, delete)
│   │   │   └── conversation_repo.py  message_repo.py  file_repo.py  settings_repo.py
│   │   │
│   │   └── db/  engine.py  tables.py  # SQLModel tables + session factory
│   │
│   ├── tests/
│   │   ├── conftest.py                # fake providers, test container, temp DB
│   │   ├── fakes/  fake_llm.py fake_embedder.py fake_vector_store.py
│   │   ├── unit/                      # mirrors app/ structure
│   │   ├── integration/               # API tests with fakes
│   │   └── eval/  eval_grounding.py   # live Ollama, marked @pytest.mark.live
│   ├── data/                          # gitignored
│   ├── pyproject.toml                 # ruff, black, mypy, pytest config
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── app/  App.tsx  providers.tsx  routes.tsx
    │   ├── features/                  # one folder per feature, each self-contained
    │   │   ├── chat/
    │   │   │   ├── components/  ChatWindow MessageList MessageBubble ChatInput ModeBadge SourceList
    │   │   │   ├── hooks/       useChatStream.ts
    │   │   │   ├── api.ts       # chat endpoints only
    │   │   │   ├── types.ts
    │   │   │   └── index.ts     # public exports of the feature
    │   │   ├── files/           (FileDropzone, FileChip, useFileUpload, api.ts, ...)
    │   │   ├── grammar/         (GrammarPane, IssueCard, DiffText, useGrammarCheck, ...)
    │   │   ├── conversations/   (Sidebar list, useConversations, ...)
    │   │   └── settings/        (SettingsDialog + one tab component per settings group)
    │   ├── shared/                    # reused by 2+ features
    │   │   ├── components/  Button Dialog Markdown Spinner Toggle Select Slider Banner
    │   │   ├── hooks/       useDebounce.ts
    │   │   ├── lib/         http.ts  sse.ts  cn.ts
    │   │   └── types/       api.ts   # shared DTO types (mirror backend schemas)
    │   ├── layout/  SplitPane.tsx  AppShell.tsx
    │   └── styles/  index.css
    ├── package.json
    └── vite.config.ts                 # proxy /api → http://localhost:8000
```

**Rules for the frontend structure**

- A feature may import from `shared/` and from another feature's `index.ts` only, never its internals.
- `shared/` never imports from `features/`.
- Components only render. Data fetching and logic go in hooks; HTTP calls go in `api.ts`.
- UI controls (buttons, dialogs, switches, tabs, menus, inputs) are shadcn/ui-style components
  (Radix primitives + Tailwind), written once in `shared/components/`. Colors are the tokens in
  `styles/index.css` (black, white and gray, plus red / green / amber for delete, done and warning
  states only). One scale: controls 32px high (small actions 28px), corners 8px (cards and windows
  12px), control text 13px. Pane toolbars and sidebar rows use `shared/lib/ui.ts`.
  Icons are plain: no colored or gray squares behind them.

---

## Commands

```bash
# Ollama (once)
ollama pull qwen3:4b-instruct
ollama pull nomic-embed-text

# Backend
cd backend
py -3.13 -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate  (3.11–3.13; 3.15 lacks wheels)
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
pytest -q                     # unit + integration (no Ollama needed)
pytest -m live                # live grounding eval (Ollama running)
ruff check . && black --check . && mypy app && lint-imports   # lint-imports = dependency direction

# Frontend
cd frontend
npm install
npm run dev                   # http://localhost:5173
npm run lint && npm run typecheck && npm run test
npm run build

# Desktop app (Windows installer; needs Rust + VS C++ build tools)
desktop\build.ps1
```

---

## Config (`backend/.env.example`)

Environment-level config only. User-facing options live in Settings (section 5b of the plan).

```
OLLAMA_BASE_URL=http://127.0.0.1:11434   # not "localhost": slow IPv6 fallback on Windows
DATA_DIR=./data
MAX_UPLOAD_MB=25
LOG_LEVEL=INFO
CORS_ORIGINS=http://localhost:5173
ALLOWED_HOSTS=localhost,127.0.0.1         # other Host headers are refused (DNS rebinding)
```

---

## Conventions

- **Python:** type hints everywhere (`mypy --strict` clean), async I/O, Pydantic for every
  request and response, dataclasses for domain models. Constructor injection: dependencies are
  passed into `__init__`, never imported and created inside a class.
- **TypeScript:** strict mode, no `any`, function components, named exports.
- **Errors:** raise a subclass of `AppError` in services; one handler in `main.py` maps it to
  HTTP (`OllamaUnavailable` → 503 `{ "error": "ollama_unavailable", "message": ... }`).
  Never catch broad `Exception` except at that boundary.
- **Streaming:** `/api/chat` uses SSE with event types `token`, `sources`, `progress`, `done`, `error`.
- **Naming:** Python `snake_case` modules/functions, `PascalCase` classes; React components
  `PascalCase.tsx`, hooks `useX.ts`. Interfaces are nouns (`Embedder`), implementations name the tool (`OllamaEmbedder`).
- **Comments:** explain _why_, not _what_. Every public class and function has a one-line docstring.
- Write or update tests in the same change. Services are tested with fakes from `tests/fakes/`.
- **Commits:** commit every feature as soon as it is done and its checks pass: one commit per
  feature, never one bulk commit for a whole phase, and push it right away. Brief messages,
  no co-author/attribution lines.

## Definition of done (for every task)

- [ ] Runs locally with the commands above
- [ ] Tests added; `pytest` and `vitest` pass; lint and type checks pass
- [ ] Follows the dependency direction and the KISS/DRY/SOLID checklist in `CODING_STANDARDS.md`
- [ ] No cloud API calls introduced (other than the opt-in Anthropic provider of rule 1)
- [ ] Phase checklist in `docs/PROJECT_PLAN.md` ticked
