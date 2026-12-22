# Fused

**Fusion intelligence:** learning, your files, projects, writing and code safety fused into one
private AI (formerly *Train of Thoughts*). Ask anything and get an answer explained step by step, in
plain words, with a real-life example. Import a file and it answers **only from that file**,
with page numbers. A second window corrects your English while you type.

Everything runs on your own computer through [Ollama](https://ollama.com). No cloud AI,
no account, no telemetry. After the models are downloaded it works without internet.
If you want, you can also chat with Anthropic's Claude models (off by default, see below).

**[Try the live demo](https://andreispdev.github.io/fused/)** in your browser: the real screens on
made-up data, with prepared answers. Its source is in [site/](site/).

![Chat with a lesson answer and live grammar corrections](docs/screenshots/chat-light.png)

The screenshots here are the app's real screens with made-up data, taken from the live demo.

## Watch the tour

A 100-second film of every feature, recorded in the real app with demo data
(made with Remotion: see [showcase/](showcase/README.md)). It was recorded before the rename,
so the app still shows its old name, Train of Thoughts.

[![Play the Fused tour (100 s)](docs/screenshots/showcase-poster.jpg)](docs/showcase.mp4)

## About

Fused brings a patient tutor and the tools you work with together in one place: your files,
projects, documents and code folders. It is made for people who learn best one step at a time.
Most chatbots answer with a wall of text. This one answers in order: the quick answer first,
then the map, then each step, then an example from your own world (basketball, cooking,
gaming...), then a short recap and a quiz.

The logo is two tracks merging into one line, an F, with a node at each end: separate parts
fused into one answer.

It is built for privacy and for slow learners:

- **Private by default:** your questions, files and chats never leave your computer.
- **Honest with files:** in Document mode it answers only from your file and says so when the
  answer isn't there, instead of guessing.
- **Plain words:** short sentences, everyday examples, and a grammar helper that shows you
  *why* a sentence is wrong, not just the fix.

## Features

- **Teaching answers:** Quick Answer → Outline → Step-by-Step → Real-Life Scenario → Key
  Takeaways → a small quiz. Pick the level (Simple, Standard, Expert), the scenario theme
  (basketball, gaming, cooking, school...) and the format (Lesson, Plain chat, or Auto).
- **Answer language and length, per chat:** the *Answer* menu above the message box picks the
  language (same as your question, English, Tagalog, Taglish, or English with the real-life
  scenario in Tagalog) and the length (Short, Medium or Elaborated).
- **Document mode:** import a PDF, Word, PowerPoint, Excel, CSV, text, Markdown or code file,
  or a picture. Answers come only from the file, and the pages used are listed under the answer.
  If the answer is not in the file, it says *"This information is not in the document."*
  Numbers or claims the file doesn't back up are flagged under the answer as *Double-check*.
  Summarize, Key points and Extract tables work on the whole file.
- **Pictures and scanned PDFs:** a local vision model copies the text in a picture or a
  scanned page and describes the rest (PNG, JPG, GIF, BMP, WebP).
- **Help when you're stuck:** *Explain simpler* asks again one level easier. *Make it clearer*
  lets you tick what you want added (a scenario, a table, numbered steps, examples or a quiz).
  *Ask next* suggests follow-up questions. Highlight any word in a message and press
  **Explain** to get a short explanation in a small window.
- **Grammar Checker (English only):** fixes appear about 2 seconds after you stop typing, in
  whole sentences with the full corrected message. The reason for each fix follows a few
  seconds later. *Better ways to say it* gives fluent, standard and professional versions.
- **Comfort:** read aloud, font size, a dyslexia-friendly font, line spacing, light and dark
  theme, a phone layout.
- **Search:** press Ctrl+K (or the search icon) to find words in this chat or in all chats,
  then jump straight to the message.
- **Organize:** pin chats, sort them into folders, and export a chat to Markdown or PDF.
- **Projects that remember:** a folder is a project. Facts told in one of its chats ("James is
  my friend, he plays basketball") are known in its other chats, and nowhere else.
- **Roles:** each chat can be a **Tutor** (lesson answers), a **Reader** (answers only from the
  project's files), a **Writer** (letters and documents) or a **Reviewer** (checks your text).
- **Notes, tasks and reminders:** each project has notes and tasks with due dates and reminders
  (once, daily or weekly). **Today** lists what is due. The desktop app keeps running in the
  tray so reminders still appear.
- **Documents:** write letters in a rich-text editor while the Grammar Checker checks them. Upload
  a Word template with `{{placeholders}}` and the Writer fills them in. Export to Word, Excel
  or PDF.
- **Folder workspace:** link a folder on this computer to a project. Ask about its files (sources
  show the file and line), or ask for a change: the local model proposes edits, you review each
  file's diff, approve or reject it, and **Undo** puts the old version back. Keys, `.env` files,
  `node_modules` and `.gitignore`d files are skipped.
- **Problem and security scan:** scan a linked folder with Bandit (risky Python), gitleaks
  (passwords and keys left in files), OSV-Scanner (packages with known vulnerabilities) and
  Semgrep (if installed). Problems are listed by severity, file and line, each explained in
  plain words. **Fix this** proposes a change that waits for your approval.
- **Dashboard:** your usage (chats, questions, files, grammar checks), questions per day,
  model speed and tokens, and live CPU, memory and disk use.
- **Remembers you:** tell it about yourself ("I'm Andrei, I study nursing") and new chats know
  it too. See and forget what it remembers in Settings → Model.
- **Claude models (optional):** turn them on in Settings → Model to chat with Claude instead
  of a local model.
- **Privacy and security:** an optional PIN lock that encrypts your chats (AES-256), and clear
  everything in one click. The local server only answers this computer, refuses other host
  names, and refuses changes sent by other websites' pages.

| Document mode | Settings |
| --- | --- |
| ![Document mode: an answer from the file, its pages and follow-up questions](docs/screenshots/document-mode.png) | ![Settings, grouped like macOS](docs/screenshots/settings.png) |

| Dark theme | Dashboard |
| --- | --- |
| ![A lesson answer in the dark theme](docs/screenshots/chat-dark.png) | ![Dashboard with usage, model speed and live computer stats](docs/screenshots/dashboard.png) |

## Setup

You need **Ollama**, **Python 3.11–3.13** (3.13 recommended; newer versions lack some
packages) and **Node.js 20+**.

### 1. Models (once)

```powershell
ollama pull qwen3:4b-instruct
ollama pull nomic-embed-text
ollama pull qwen2.5vl:3b       # optional: reads pictures and scanned PDFs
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

### 4. Scanners (optional)

Bandit comes with the backend. In a project's **Folder → Problems** tab, **Get scanners**
downloads fixed versions of gitleaks and OSV-Scanner (about 70 MB) from their official GitHub
releases and keeps them only if their SHA-256 checksum matches. **Update security data**
downloads Semgrep's rules and the vulnerability lists (about 40 MB). Scans run offline after
that. Semgrep is used only if it is already installed (`pip install semgrep`), with its usage
data turned off.

### 5. Claude models (optional)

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
step 1). Closing the window keeps it in the tray, so reminders still come; **Quit** in the
tray menu stops it. Your chats are kept in `%LOCALAPPDATA%\dev.trainofthoughts.desktop` (the
folder keeps the app's first name, so chats carried over from Train of Thoughts), apart from
the `backend/data/` folder that the development setup uses.

To build the installer you also need [Rust](https://rustup.rs) and the Visual Studio C++ build
tools (Tauri needs both), plus the backend venv and `npm install` from the setup steps above:

```powershell
desktop\build.ps1
```

It builds the screens, bundles the server with PyInstaller (no Python needed on the target
computer) and wraps both in a [Tauri](https://tauri.app) window. The installer
(`Fused_<version>_x64-setup.exe`) is at `desktop\src-tauri\target\release\bundle\nsis\`. It installs for the current user, so no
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
| A picture or scanned PDF gives no text | Pull the vision model: `ollama pull qwen2.5vl:3b` (or pick another one in **Settings → Model**). Each scanned page takes a few seconds; up to 30 pages are read per file. |
| "File is too large" | The limit is 25 MB (`MAX_UPLOAD_MB` in `backend/.env`). |
| The Grammar Checker says "English only" | Grammar checking works for English. Tagalog and other languages turn it off on purpose. |
| Answers about news or "the latest" are old | The model only knows what it learned in training and cannot browse the web. It says so in such answers. |
| Forgot the PIN | Use *Forgot your PIN?* on the lock screen. It resets the app and deletes the encrypted chats. |
| Desktop app: "already open, or another program uses port 47723" | Close the other Fused window (look in the tray). If none is open, another program uses that port. |
| Desktop app: "The app's local server stopped" | Open the `backend.log` file the message names; the last lines say why. |
| `pip install` fails on Python 3.14+ | Use Python 3.13: `py -3.13 -m venv .venv`. |

## Project layout

- `backend/`: FastAPI app. Routes → services → domain, with Ollama, Chroma and SQLite
  behind small interfaces. All prompts are in `backend/app/prompts/`.
- `frontend/`: React + Vite + TypeScript, shadcn/ui components (Radix + Tailwind), one
  folder per feature.
- `desktop/`: the Windows app: PyInstaller recipe, Tauri window (Rust) and `build.ps1`.
- `docs/PROJECT_PLAN.md` and `docs/PROJECT_PLAN_V2.md`: what is built, phase by phase.
- `docs/CODING_STANDARDS.md`: how the code is written.

Your chats, files and settings are stored in `backend/data/` (never committed).
