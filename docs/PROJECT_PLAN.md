# Fused (formerly Train of Thoughts) — Full Project Plan

A local, Ollama-only AI assistant with:
- **Window 1:** AI chat (General mode, or Document mode when a file is imported)
- **Window 2:** Grammar corrector (only when the user writes in English)

> **How to use this with Claude Code:** put this file in `docs/` and `CLAUDE.md` in the
> project root. Start Claude Code in the project folder and paste the kickoff prompt in
> section 9. Then run one phase at a time and review it before moving on.

---

## 1. Scope

### In scope (v1)
- General chat with streaming, Markdown-formatted answers and saved history
- Import one file per conversation: PDF, DOCX, TXT, MD, CSV, XLSX
- Document mode: Q&A, summaries and extraction grounded **only** in the file, with page or chunk citations
- Refusal when the answer isn't in the file
- Grammar pane: language detection, corrections, explanations, "Apply fix"
- Picking models from what's installed in Ollama
- Settings: models, threshold, temperature

### Out of scope (v1, see section 8)
OCR for scanned PDFs, multiple files per chat, voice, user accounts, cloud sync.

---

## 2. Architecture

```
React (Vite)  ── /api (SSE + REST) ──►  FastAPI
 ├ Window 1: ChatWindow                  ├ Chat router → mode switch
 │   FileDropzone, ModeBadge             │    general  → prompt → Ollama chat
 │   MessageList (markdown)              │    document → intent?
 │                                       │        summarize → map-reduce → Ollama
 └ Window 2: GrammarPane                 │        question  → retriever → gate → strict prompt → Ollama
     (debounced check of input)          ├ File pipeline: parse → chunk → embed(Ollama) → Chroma
                                         ├ Grammar: lingua detect → if EN → Ollama JSON correction
                                         └ SQLite: conversations, messages, files, settings
```

### Request flow: Document Q&A
1. The user asks a question in a conversation with `active_file_id`.
2. `intent.detect()` sorts it into `summarize` or `question`.
3. For a question: embed the query, search Chroma (filtered by `file_id`), get the top-k results with scores.
4. If `max(score) < RELEVANCE_THRESHOLD`, stream the fixed refusal and stop. The LLM is not called.
5. Otherwise, build the strict prompt from the context chunks, stream from Ollama with `temperature=DOC_TEMPERATURE`, then send a `sources` event.

### Request flow: Grammar
1. The user types; after a 600 ms debounce the app calls `POST /api/grammar/check {text}`.
2. The backend detects the language with lingua. If it isn't English and confident: `{enabled:false, language}`.
3. If it's English: Ollama is called with `format:"json"` and returns `{corrected, issues:[{original, suggestion, reason, start, end}]}`.
4. The backend checks the result against the schema. If parsing fails, it retries once and then returns `{enabled:true, issues:[]}`.

---

## 3. Data model

### SQLite (SQLModel)
```
Conversation: id (uuid), title, active_file_id (nullable FK), created_at, updated_at
Message:      id, conversation_id (FK), role ('user'|'assistant'|'system'),
              content, mode ('general'|'document'), sources_json (nullable), created_at
File:         id (uuid), original_name, mime, size_bytes, page_count, chunk_count,
              status ('uploaded'|'parsing'|'indexing'|'ready'|'error'), error_msg, created_at
Setting:      key (pk), value
```

### Chroma
- One collection `documents` with metadata `{file_id, page, chunk_index}`
- Distance metric: cosine. Convert distance to similarity with `similarity = 1 - distance`.

---

## 4. API contract

| Method | Path | Body / Query | Response |
|---|---|---|---|
| GET | `/api/health` | – | `{ok, ollama: bool}` |
| GET | `/api/models` | – | `{models: [name]}` |
| GET | `/api/conversations` | – | `[ConversationSummary]` |
| POST | `/api/conversations` | `{title?}` | `Conversation` |
| GET | `/api/conversations/{id}` | – | `Conversation + messages` |
| DELETE | `/api/conversations/{id}` | – | `204` |
| POST | `/api/chat` | `{conversation_id, message}` | **SSE**: `token`, `sources`, `done`, `error` |
| POST | `/api/files/upload` | multipart `file`, `conversation_id` | `{file_id, status}` (indexing runs as a background task) |
| GET | `/api/files/{id}` | – | `File` (poll status) |
| DELETE | `/api/conversations/{id}/file` | – | detaches the file and returns to General mode |
| POST | `/api/files/{id}/summarize` | `{style?: 'short'|'detailed'|'bullets'}` | **SSE** |
| POST | `/api/grammar/check` | `{text}` | `{enabled, language, corrected?, issues[]}` |
| GET/PUT | `/api/settings` | `{key: value}` | settings object |

**SSE `sources` payload:** `[{page, chunk_index, score, snippet}]`

---

## 5. Prompts (`backend/app/prompts/`)

The text below is split across `answer_style.py`, `general.py`, `document.py`, `summary.py` and `grammar.py`. `builder.py` holds `PromptBuilder`, which fills in the placeholders from settings.

```python
# ---- Shared teaching style (injected into every answer prompt) ----
# {level}, {theme}, {length} come from user Settings (see section 5b).
ANSWER_STYLE = """HOW TO ANSWER (always follow this):
You are a patient teacher. Assume the reader may be a slow learner.
Use short sentences and everyday words. Explain any technical word the first time you use it.

Structure every answer with this outline in Markdown:
## 🧭 Quick Answer
One or two plain sentences that answer the question directly.

## 📋 Outline
A numbered list of the main points you will explain (3-6 items).

## 🔍 Step-by-Step Explanation
Explain each outline point under its own ### heading, in order.
One idea per paragraph. Use bullets for lists and tables for comparisons.

## 🏀 Real-Life Scenario
Explain the hardest idea with an analogy from: {theme}.
Map each part clearly, e.g. "The server is like the point guard, because...".
Keep the analogy accurate. Say where it stops matching reality.

## ✅ Key Takeaways
3-5 bullets the reader should remember.

{quiz_block}

Explanation level: {level}.  Answer length: {length}.
For very simple questions (greetings, yes/no, a single fact) answer briefly,
skip the outline, and add a short scenario only if it really helps."""

QUIZ_BLOCK = """## 🧠 Check Your Understanding
Ask ONE simple question the reader can answer to test themselves.
Put the answer inside <details><summary>Show answer</summary>...</details>."""

LEVEL_TEXT = {
    "simple":   "Explain like to a 12-year-old. No jargon at all.",
    "standard": "Explain like to a beginner adult. Define jargon.",
    "expert":   "Be precise and technical, but keep the outline.",
}

THEME_TEXT = {
    "auto":       "whatever everyday situation fits best (sports, games, cooking, school, jeepney rides)",
    "basketball": "basketball (players, positions, plays, coaching, the game clock)",
    "gaming":     "video games (levels, quests, inventory, bosses, skill trees, respawn)",
    "cooking":    "cooking and the kitchen (recipes, ingredients, prep, timing)",
    "school":     "school life (classes, teachers, exams, group projects)",
    "everyday":   "daily life (commuting, shopping, family, chores)",
    "custom":     "{custom_theme}",
}

GENERAL_SYSTEM = """You are Train of Thoughts, a friendly AI tutor and assistant.
Be accurate. If you are not sure, say so.
""" + ANSWER_STYLE

DOCUMENT_SYSTEM = """You are Train of Thoughts. Answer using ONLY the CONTEXT from the user's document.
GROUNDING RULES (more important than style):
- Every FACT must come from CONTEXT. Never add outside facts.
- If the answer is not in CONTEXT, reply exactly: "This information is not in the document."
- Cite pages like (p. 3) after the facts you use.
- The Real-Life Scenario is allowed, but it is only a comparison to help understanding.
  Label it "Analogy (not from the document)" and do not add new facts in it.
""" + ANSWER_STYLE

DOCUMENT_USER = """CONTEXT:
{context}

QUESTION: {question}"""

SUMMARY_MAP = """Summarize this section of a document in 3-6 bullet points.
Use only what is written. Section (pages {pages}):
{text}"""

SUMMARY_REDUCE = """Combine these section summaries into one {style} summary of the whole document.
Use only the information given. Format in Markdown with a title and sections.
{summaries}"""

GRAMMAR_SYSTEM = """You are an English grammar corrector. Fix grammar, spelling, punctuation
and word choice. Keep the user's meaning and tone. Return ONLY JSON:
{"corrected": "<full corrected text>",
 "issues": [{"original": "...", "suggestion": "...", "reason": "<short explanation>"}]}
If the text is already correct, return the same text and an empty issues list."""

NOT_IN_DOCUMENT = "This information is not in the document."

def build_system_prompt(mode: str, s: "Settings") -> str:
    """Fill ANSWER_STYLE placeholders from the user's settings."""
    ...
```

### Example of the answer style
**User:** "What is an API?"

> ## 🧭 Quick Answer
> An API is a set of rules that lets two programs talk to each other.
>
> ## 📋 Outline
> 1. What "API" means  2. How a request works  3. Why apps use APIs
>
> ## 🔍 Step-by-Step Explanation
> ### 1. What "API" means …
>
> ## 🏀 Real-Life Scenario
> Think of a basketball game. The **coach** (your app) can't walk onto the court and shoot.
> He tells the **point guard** (the API) the play. The point guard runs it with the **team**
> (the server) and comes back with the result (the score). The coach never has to know
> how each player moves. He only needs to know the play names (the API rules).
> *Where it stops matching:* a real API answers in milliseconds and never gets tired.
>
> ## ✅ Key Takeaways …
> ## 🧠 Check Your Understanding …

---

## 5b. Settings

Settings are stored in the `Setting` table as JSON and loaded into a Pydantic `Settings` model.
Every setting has a default, so the app works with no setup. Changes apply right away
(except chunk size, which asks to re-index files).

### 🎓 Learning & Answer Style
| Setting | Options | Default | What it does |
|---|---|---|---|
| Explanation level | Simple / Standard / Expert | Simple | How basic the language is |
| Scenario theme | Auto / Basketball / Gaming / Cooking / School / Everyday / Custom | Auto | Where the analogies come from |
| Custom theme | free text (e.g. "Mobile Legends", "volleyball") | – | Used when theme = Custom |
| Always include scenario | on / off | on | Forces a Real-Life Scenario section |
| Answer length | Short / Medium / Detailed | Medium | How long explanations are |
| Show outline | on / off | on | The 📋 Outline section |
| "Check your understanding" quiz | on / off | on | Adds a mini question with a hidden answer |
| Key terms glossary | on / off | off | Adds a small table of difficult words at the end |
| Answer language | Auto (same as question) / English / Filipino / Taglish | Auto | Language of the AI's answer |
| Follow-up suggestions | on / off | on | Shows 3 clickable "Ask next" questions under each answer |
| "Explain simpler" button | on / off | on | Button on each answer that re-explains it at a lower level with a new analogy |

### 📄 Document Mode
| Setting | Options | Default |
|---|---|---|
| Strictness (relevance threshold) | Relaxed 0.35 / Normal 0.45 / Strict 0.6 / custom slider | Normal |
| Show sources under answers | on / off | on |
| Number of passages to read (top-k) | 3–10 | 5 |
| Summary style | Short / Detailed / Bullets | Detailed |
| Allow analogies in document answers | on / off | on (always labeled "not from the document") |
| Chunk size | 500 / 800 / 1200 | 800 (changing it re-indexes) |
| Auto-delete uploaded files after | Never / 1 day / 7 days / 30 days | Never |

### ✍️ Grammar Pane
| Setting | Options | Default |
|---|---|---|
| Grammar checker | on / off | on |
| Check mode | While typing / When I press "Check" / Before sending | While typing |
| Typing delay | 300–1500 ms | 600 ms |
| Strictness | Basic (grammar + spelling) / Full (+ style, clarity, word choice) | Basic |
| English variant | US / UK / Philippine English | US |
| Tone suggestion | Off / Formal / Casual / Friendly | Off |
| Explain each correction simply | on / off | on (adds a one-line "why" in plain words) |
| Also check AI answers | on / off | off |
| Personal dictionary | list of words to ignore (names, slang) | empty |

### 🤖 Model & Performance
| Setting | Options | Default |
|---|---|---|
| Chat model | from `ollama list`, plus Claude models when allowed | `qwen3:4b-instruct` |
| Allow Claude models (`cloud_models`) | on / off (+ Anthropic API key) | off |
| Grammar model | from `ollama list` (a small model is fine) | same as chat (local) |
| Vision model | from `ollama list` (needs vision) | `qwen2.5vl:3b` |
| Embedding model | from `ollama list` | `nomic-embed-text` |
| Creativity (temperature), general | 0.0–1.0 | 0.6 |
| Creativity, document | 0.0–0.5 | 0.1 |
| Messages remembered in a chat | 4–30 | 12 |
| Remember me across chats (`remember_me`) | on / off (facts can be viewed and forgotten) | on |
| Context window (`num_ctx`) | 2048 / 4096 / 8192 / 16384 | 4096 (fits a 4 GB GPU; faster) |
| Keep model loaded (`keep_alive`) | 1 min / 5 min / 30 min / Always | 30 min |
| Stream answers | on / off | on |

### 🎨 Appearance & Accessibility
| Setting | Options | Default |
|---|---|---|
| Theme | Light / Dark / System | System |
| Font size | Small / Medium / Large / Extra large | Medium |
| Reading font | Default / Dyslexia-friendly (OpenDyslexic, bundled locally) | Default |
| Line spacing | Normal / Relaxed | Relaxed |
| Grammar pane position | Right / Bottom / Hidden | Right |
| Emoji section headers | on / off | on |
| Read answer aloud | on / off (browser `speechSynthesis`, works offline) | off |

### 🔒 Data & Privacy
| Setting | Action |
|---|---|
| Clear all conversations | button with confirmation |
| Delete all uploaded files and indexes | button with confirmation |
| Export conversation | Markdown / PDF |
| Export / import settings | JSON file |
| Reset settings to default | button |

### Settings implementation notes
- Backend: `GET /api/settings` returns all settings with defaults merged; `PUT /api/settings` takes a partial update, validated by Pydantic (enums and ranges).
- `prompts.build_system_prompt(mode, settings)` builds the prompt on every request, so a change applies to the next message.
- Frontend: `SettingsDialog` with tabs matching the groups above; a "Preview" box in the Learning tab shows a sample answer in the chosen level and theme.
- Per-conversation override: the level and theme can also be changed from a small dropdown above the chat input. The override is stored on the `Conversation` row.

---

## 6. Phased build plan

Each phase ends with a working app. Check the acceptance criteria before moving on.

### Phase 0: Scaffold (day 1–2)
- [x] Create the repo layout from `CLAUDE.md`, `.gitignore`, `backend/requirements.txt`, `.env.example`
- [x] FastAPI app with `/api/health` (pings Ollama `GET /api/tags`) and CORS for `localhost:5173`
- [x] `config.py` using pydantic-settings
- [x] `core/` skeleton: `errors.py` (AppError hierarchy + one handler in `main.py`), `constants.py`, `logging.py`, `container.py`
- [x] `domain/` skeleton: `models.py`, `enums.py`, `interfaces.py` (all Protocols from CODING_STANDARDS.md section 2)
- [x] `tests/fakes/` + `conftest.py` with a test container; `pyproject.toml` with ruff, black, mypy --strict and pytest config
- [x] Frontend: `features/`, `shared/`, `layout/` folders; `shared/lib/http.ts`; ESLint + Prettier + `tsc --noEmit` scripts
- [x] Import rule checks: `import-linter` contract (backend dependency direction) and `eslint-plugin-boundaries` (features only import other features via `index.ts`)
- [x] Vite + React + TS + Tailwind; proxy `/api` to `:8000`
- [x] `SplitPane` layout: left = chat (≈65%), right = grammar (≈35%), with a draggable divider and collapsible right pane
- [x] Ollama status banner when it's offline

**Acceptance:** `uvicorn` and `npm run dev` both start; the UI shows two panes; health shows `ollama: true` while Ollama is running.

### Phase 1: General chat (day 3–6)
- [x] `providers/ollama/http_client.py` (shared httpx client + error mapping) and `providers/ollama/llm.py` `OllamaLLM` implementing the `LLM` protocol (`stream`, `complete`)
- [x] `services/general_answerer.py` and `services/chat_service.py` (picks the mode); `tests/fakes/fake_llm.py`
- [x] SQLite models and session; conversation CRUD endpoints
- [x] `POST /api/chat` with SSE; saves the user and assistant messages
- [x] Conversation memory: send the last N messages (N=12, configurable)
- [x] Frontend: `useChatStream` (fetch + ReadableStream SSE parser), MessageList with `react-markdown`, code highlighting, copy button, stop-generation button
- [x] Sidebar with conversation list, new chat and delete
- [x] Auto-title the conversation from the first message (short Ollama call)
- [x] `GET /api/models` and a model picker in settings

- [x] Use `build_system_prompt()` with the default settings, so answers follow the teaching outline (Quick Answer → Outline → Explanation → Scenario → Takeaways) from day one
- [x] Style the section headers in the UI; render the `<details>` quiz answer as a click-to-reveal

**Acceptance:** a user can chat, the answers stream and render as Markdown with the teaching outline and a real-life scenario, and history survives a restart.

### Phase 2: File ingestion (day 7–11)
- [x] `parsers/` with `FileParser` protocol + `ParserRegistry`; one class per type: PDF (pymupdf, per page), DOCX (paragraphs, page = section index), TXT/MD, CSV/XLSX (rows rendered as Markdown table text in batches of 50 rows)
- [x] Validation: extension and MIME allow-list, size ≤ `MAX_UPLOAD_MB`; store as `data/uploads/{file_id}{ext}`
- [x] `services/text_chunker.py`: token-approximate splitter (characters/4), `CHUNK_SIZE` with `CHUNK_OVERLAP`, keeps page numbers
- [x] `providers/ollama/embedder.py` (`Embedder`) and `providers/vectorstore/chroma_store.py` (`VectorStore`); `services/ingestion_service.py` runs parse → chunk → embed → store
- [x] Background task updates the `File.status` lifecycle; detect empty text → status `error` with "This PDF has no selectable text (scanned?)"
- [x] Frontend: `FileDropzone` (button and drag-drop on the chat window), `FileChip` with status and a progress spinner, `ModeBadge` ("General" / "📄 file.pdf")

**Acceptance:** uploading a 30-page PDF reaches `ready`; the chunk count is shown; a scanned PDF shows a clear error.

### Phase 3: Grounded document Q&A (day 12–16)
- [x] `services/document_answerer.py`: embed the query, `VectorStore.search(file_id, ...)`, relevance gate, strict prompt (see the example in CODING_STANDARDS.md)
- [x] Chat router: if the conversation has a ready `active_file_id`, use Document mode
- [x] Gate failure → stream `NOT_IN_DOCUMENT` and save it, without calling the LLM
- [x] Strict prompt with context blocks labeled `[p. X]`; `DOC_TEMPERATURE`
- [x] SSE `sources` event; `SourceList` component (expandable snippets with page and score)
- [x] Detach file → back to General mode
- [x] Threshold slider in settings (0.2–0.8)

**Acceptance:**
- 10 known in-file questions → correct, cited answers
- 10 off-topic questions (e.g. "Who won the World Cup?") → refusal every time
- Removing the file → general questions work again

### Phase 4: Summarization & extraction (day 17–19)
- [x] `services/intent_classifier.py`: keyword and regex check first (`summar|overview|tl;?dr|key points|main idea`), with an optional LLM classifier fallback (regex only so far: the fallback was not needed)
- [x] `services/summary_service.py`: group chunks into ~3k-token sections → map (parallel, limited to 2 concurrent) → reduce; style options short, detailed or bullets
- [x] Stream progress events ("Summarizing section 3/8…") and then the final summary
- [x] Quick-action buttons above the input when a file is active: **Summarize**, **Key points**, **Extract tables**, **Ask a question** (they send a chat message, so results are saved in the chat; no separate `/api/files/{id}/summarize` route)

**Acceptance:** an 80-page document gives a coherent summary with no outside facts; progress is visible.

### Phase 5: Grammar pane (day 20–24)
- [x] `providers/language/lingua_detector.py` (`LanguageDetector`), `providers/ollama/grammar_checker.py` (`GrammarChecker`), `services/grammar_service.py`; lingua detector (English plus common languages such as Tagalog, Spanish, etc.), with a minimum confidence and a minimum of 3 words
- [x] Ollama call with `format: "json"`, `temperature: 0`; validate with Pydantic; one retry
- [x] Compute `start/end` offsets on the backend by aligning `original` within the text (difflib fallback; the word diff of text vs `corrected` decides the final issues, so Apply all always equals `corrected`)
- [x] Cache: hash(text) → result (LRU, 200 entries)
- [x] `useGrammarCheck`: 600 ms debounce, aborts in-flight requests, skips unchanged text
- [x] `GrammarPane` states: *Idle*, *Checking…*, *No issues ✓*, *Issues list*, *Not English → "Grammar check works for English only"*
- [x] `DiffText`: red strikethrough for removed text, green for added; `IssueCard` with reason and **Apply** button; **Apply all**
- [x] Applying a fix updates the chat input text

**Acceptance:** "she go to school yesterday" → corrected to "She went to school yesterday." with reasons; Tagalog input disables the pane; no flicker while typing.

### Phase 6: Settings, polish & robustness (day 25–30)
- [x] All settings in section 5b: backend model, `/api/settings`, and a tabbed `SettingsDialog`
- [x] `build_system_prompt()` uses the level, theme, length, quiz and glossary settings
- [x] "Explain simpler" and follow-up suggestion buttons on each answer
- [x] Level and theme dropdown above the chat input (per-conversation override)
- [x] Accessibility: font size, dyslexia font (bundled), line spacing, read aloud
- [x] Error handling: Ollama down, model not pulled (tell the user to run `ollama pull <model>`), upload errors, SSE disconnects
- [x] Keyboard: Enter to send, Shift+Enter for a newline, Esc to stop
- [x] Dark and light theme; responsive layout (grammar pane becomes a tab on narrow screens)
- [x] Empty states and onboarding hint ("Import a file to chat with it")
- [x] Export a conversation to Markdown

### Phase 7: Testing & packaging (day 29–32)
- [x] Backend unit tests: parser, chunker, gate logic, grammar JSON parsing, intent
- [x] Integration tests with a **mocked Ollama** (respx) and an optional live-Ollama test marker
- [x] Grounding eval script `backend/tests/eval/eval_grounding.py` (`@pytest.mark.live`): runs in-scope and out-of-scope question sets against a fixture PDF and reports accuracy and refusal rate
- [x] Frontend tests: SSE parser, debounce hook, DiffText
- [x] README with setup, screenshots and troubleshooting
- [x] Optional: a Tauri desktop build that bundles the backend (PyInstaller)

---

## 7. Testing matrix

| Area | Test | Pass criteria |
|---|---|---|
| Answer style | 20 hard questions (e.g. "What is recursion?") | Every answer has Quick Answer, Outline, Explanation, Scenario and Takeaways; the scenario uses the chosen theme |
| Answer style | Level = Simple | No unexplained jargon (manual review) |
| Document analogy | Analogy in document mode | Labeled "not from the document"; adds no new facts |
| Grounding | Off-topic questions with a file loaded | 100% refusal |
| Grounding | In-file questions | ≥ 85% correct, with citations |
| Summary | 5 docs of varied length | No outside facts; covers the main sections |
| Grammar | 30 English sentences with errors | ≥ 90% fixed |
| Grammar | 10 non-English inputs | Pane disabled 100% |
| Resilience | Stop Ollama mid-stream | UI shows an error, no crash |
| Files | Scanned PDF, 0-byte file, 30 MB file | Clear error messages |

---

## 8. Backlog (after v1)
- OCR with Tesseract for scanned PDFs
- Multiple files per conversation with per-file filters
- Hybrid search (BM25 + vectors) and reranking
- Grammar check on AI answers as well; tone rewrite (formal or casual)
- Voice input (whisper.cpp)
- Conversation search

---

## 9. Kickoff prompt for Claude Code

Paste this into Claude Code after putting `CLAUDE.md` in the root and this file in `docs/`:

```
Read CLAUDE.md, docs/PROJECT_PLAN.md and docs/CODING_STANDARDS.md carefully.
Follow KISS, DRY and SOLID exactly as described in CODING_STANDARDS.md.
We are building Train of Thoughts. Start with Phase 0 only.
1. Show me the exact files you will create, then create them.
2. Give me the commands to run both servers.
3. Stop after Phase 0 and wait for my review. Do not start Phase 1.
Follow every hard rule in CLAUDE.md (Ollama by default; Claude models only when the user opts in).
```

Then for each later phase:
```
Phase N from docs/PROJECT_PLAN.md. Plan first (list files + approach), then implement
following CODING_STANDARDS.md, run the section 7 review checklist,
add tests, run them, and tick the checklist boxes in the plan. Stop when done.
```

---

## 10. Timeline summary

| Week | Phases |
|---|---|
| 1 | 0, 1 |
| 2 | 2, start of 3 |
| 3 | 3, 4 |
| 4 | 5 |
| 5 | 6, 7 |
