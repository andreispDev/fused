# Train of Thoughts

A local, offline AI tutor. Ask anything and get an answer explained step by step, in plain
words, with a real-life example. Import a file and it answers **only from that file**, with
page numbers. A second window corrects your English while you type.

Everything runs on your own computer through [Ollama](https://ollama.com). No cloud AI,
no account, no telemetry. After the models are downloaded it works without internet.
If you want, you can also chat with Anthropic's Claude models (off by default, see below).

![Chat with a lesson answer and live grammar corrections](docs/screenshots/chat-light.png)

## Features

- **Teaching answers:** Quick Answer → Outline → Step-by-Step → Real-Life Scenario → Key
  Takeaways → a small quiz. Pick the level (Simple, Standard, Expert), the scenario theme
  (basketball, gaming, cooking, school...) and the format (Lesson, Plain chat, or Auto).
- **Document mode:** import a PDF, Word, Excel, CSV or text file. Answers come only from the
  file, and the pages used are listed under the answer. If the answer is not in the file, it says
  *"This information is not in the document."* Summarize, Key points and Extract tables work
  on the whole file.
- **Grammar pane (English only):** fixes shown in whole sentences with the reason, the full
  corrected message, and *Better ways to say it* (fluent, standard, professional).
- **Comfort:** read aloud, font size, a dyslexia-friendly font, line spacing, light and dark
  theme, a phone layout.
- **Search:** press Ctrl+K (or the search icon) to find words in this chat or in all chats,
  then jump straight to the message.
- **Remembers you:** tell it about yourself ("I'm Andrei, I study nursing") and new chats know
  it too. See and forget what it remembers in Settings → Model.
- **Claude models (optional):** turn them on in Settings → Model to chat with Claude instead
  of a local model.
- **Privacy:** optional PIN lock that encrypts your chats, export a chat to Markdown or PDF,
  clear everything in one click.

| Document mode | Settings | Dark theme |
| --- | --- | --- |
| ![Document mode with page citations](docs/screenshots/document-mode.png) | ![Settings dialog](docs/screenshots/settings.png) | ![Dark theme](docs/screenshots/chat-dark.png) |

## Setup

You need **Ollama**, **Python 3.11–3.13** (3.13 recommended; newer versions lack some
packages) and **Node.js 20+**.

### 1. Models (once)

```powershell
ollama pull qwen3:4b-instruct
ollama pull nomic-embed-text
```

`qwen3:4b-instruct` is the chat model (about 2.5 GB). Any other chat model works too: pull
it, then pick it in **Settings → Model**. Avoid the plain `qwen3:4b` tag: it is a "thinking"
model and takes much longer before the first word.

### 2. Backend (port 8000)

```powershell
cd backend
py -3.13 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend (port 5173)

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

### 4. Claude models (optional)

Off by default. To use them:

1. Open **Settings → Model** and turn on **Allow Claude models**.
2. Paste an Anthropic API key (from console.anthropic.com) and press **Save**. If you have
   already signed in with `ant auth login`, you can leave the key empty.
3. Pick a `claude-…` model as the **Chat model**. A cloud icon appears next to its name above
   the chat.

While a Claude model is chosen, your messages and the text of attached files are sent to
Anthropic over the internet, and Anthropic bills your account. Grammar checks, picture
reading and file search always stay on your computer. The key is stored on your computer
(encrypted while the PIN lock is on), and the screen only ever shows its last 4 characters.

## Desktop app (Windows)

The desktop app is one window with no terminals: it starts its own local server and stops it
when you close the window. **Ollama is still needed** (install it and pull the models as in
step 1). Your chats are kept in `%LOCALAPPDATA%\dev.trainofthoughts.desktop`, apart from the
`backend/data/` folder that the development setup uses.

To build the installer you also need [Rust](https://rustup.rs) and the Visual Studio C++ build
tools (Tauri needs both), plus the backend venv and `npm install` from the setup steps above:

```powershell
desktop\build.ps1
```

It builds the screens, bundles the server with PyInstaller (no Python needed on the target
computer) and wraps both in a [Tauri](https://tauri.app) window. The installer is at
`desktop\src-tauri\target\release\bundle\nsis\`. It installs for the current user, so no
admin rights are needed. Most of its size is the language detector, which has models for 75
languages built in.

## Tests

```powershell
cd backend
pytest -q                                              # unit + integration, no Ollama needed
pytest -m live tests/eval/eval_grounding.py -s         # grounding eval, needs Ollama running
ruff check . ; black --check . ; mypy app tests ; lint-imports

cd ../frontend
npm run lint ; npm run typecheck ; npm test ; npm run build
```

The **grounding eval** imports a made-up 3-page handbook and asks 12 questions it answers
and 10 it does not. It passes when at least 85% of the answers are right (with sources) and
every off-topic question is refused. Last run: **100% right, 100% refused**.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| "Ollama is not running" banner | Start Ollama (open the app, or run `ollama serve`), then reload the page. |
| "The model '…' is not installed. Run `ollama pull …`" | Run that command, or choose an installed model in **Settings → Model**. |
| The first answer takes 10+ seconds | The model is loading into memory. Later answers start in about 1 second. Settings → Model → *Keep model loaded* keeps it ready longer. |
| Every answer starts slowly (2–3 s) on Windows | Make sure `.env` says `OLLAMA_BASE_URL=http://127.0.0.1:11434`, not `localhost` (Windows tries IPv6 first and waits). |
| Answers are slow to finish | Long lesson answers take time on a small GPU. Use **Plain chat** or **Short** length, or a smaller model. |
| "This information is not in the document." for a question that is in the file | Rephrase with words from the file, or set **Settings → Documents → Strictness** to Relaxed. |
| A scanned PDF gives no text | Scanned pages are pictures; the app cannot read them yet (no OCR). Use a PDF with selectable text. |
| "File is too large" | The limit is 25 MB (`MAX_UPLOAD_MB` in `backend/.env`). |
| The grammar pane says "English only" | Grammar checking works for English. Tagalog and other languages turn it off on purpose. |
| Answers about news or "the latest" are old | The model only knows what it learned in training and cannot browse the web. It says so in such answers. |
| Forgot the PIN | Use *Forgot your PIN?* on the lock screen. It resets the app and deletes the encrypted chats. |
| Desktop app: "already open, or another program uses port 47723" | Close the other Train of Thoughts window. If none is open, another program uses that port. |
| Desktop app: "The app's local server stopped" | Open the `backend.log` file the message names; the last lines say why. |
| `pip install` fails on Python 3.14+ | Use Python 3.13: `py -3.13 -m venv .venv`. |

## Project layout

- `backend/`: FastAPI app. Routes → services → domain, with Ollama, Chroma and SQLite
  behind small interfaces. All prompts are in `backend/app/prompts/`.
- `frontend/`: React + Vite + TypeScript + Tailwind, one folder per feature.
- `desktop/`: the Windows app: PyInstaller recipe, Tauri window (Rust) and `build.ps1`.
- `docs/PROJECT_PLAN.md`: what is built, phase by phase.
- `docs/CODING_STANDARDS.md`: how the code is written.

Your chats, files and settings are stored in `backend/data/` (never committed).
