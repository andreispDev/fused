# Train of Thoughts — Plan v2: a personal multi-purpose workspace

v1 (`PROJECT_PLAN.md`, phases 0–7) built the tutor: chat, Document mode and the grammar pane.
v2 grows it into one person's offline workspace: many files, projects that remember, notes and
reminders, documents from templates, and folders on this computer that it can read, check and fix.

Every rule in `CLAUDE.md` still applies (Ollama by default, offline, grounded Document mode,
prompts in `prompts/`, settings drive behavior, KISS/DRY/SOLID, one commit per feature).
Run one phase at a time and review it before moving on.

---

## 1. Decisions

| Question | Decision |
|---|---|
| Who uses it | **One person on this computer.** No logins, roles or server. The PIN lock and vault stay. |
| Folder access | **Read, and change with undo.** Every change is shown as a before/after and approved first. |
| Claude | Unchanged (CLAUDE.md rule 1): off by default; when on, files sent to it are named first. |
| Where features run | Folder access, PDF export and reminders in the background are **desktop-only**. The website mode keeps file upload and shows reminders only while it is open. |

---

## 2. Limits of this computer, and how the plan works around them

Measured on the dashboard: 15.2 GB memory (about 13.9 GB in use), `qwen3:4b-instruct` at about
14 tokens a second.

| Limit | Effect | Answer in this plan |
|---|---|---|
| A 4B model is small | Misses real security problems and invents fake ones | Real scanners find problems; the model only explains them (Phase 13) |
| Slow writing | Summarizing 50 files takes 20+ minutes | Files are indexed in the background; questions use search (fast); whole-folder summaries are a stoppable job with progress |
| Little free memory | Models and scanners compete | One heavy job at a time (a job queue), models unloaded when idle, a warning before big jobs |
| Short context | A long project memory can't all fit in one prompt | Memory facts are searched like file passages: only the facts that match the question are sent |
| Offline | Vulnerability lists live online | "Update security data" downloads them only when the user asks |

---

## 3. New ideas in v2

### 3a. Projects (folders that remember)

A folder becomes a **project**. Every chat in a project shares:

- **Instructions:** what the project is for, e.g. "Notes about my basketball friends". Sent with
  every message in the project.
- **Project memory:** facts learned from any chat in the project, about any topic, not only the
  user (e.g. "James Yap is the user's friend", "James Yap is a basketball player"). Shown in a
  Memory panel where each fact can be edited, deleted or pinned, and opens the chat it came from.
- **Project files:** files every chat in the project can answer from (Phase 8's bulk import).

Memory has three levels, narrowest wins on conflict: **this chat → this project → about you**
(the existing cross-chat memory). A chat outside any project uses only "about you".

### 3b. Roles (what a chat is for)

Instead of typing "this chat is my reader", each chat has a **role**: a saved set of
instructions, answer format and allowed tools. Built in: **Tutor** (today's teaching style),
**Reader** (answers only from files, cites them), **Writer** (makes letters and documents),
**Reviewer** (checks a folder for problems). Users can copy a role and change it. A project can
set a default role for its new chats.

So the two examples become:

| Example | In v2 |
|---|---|
| grp1: "James Yap is my friend…", "What can James Yap do?" | Project "Friends". The first chat stores the facts; any later chat in the project answers from them |
| grp2: "this chat is my reader / my creator of documents" | Project "Work" with two chats: one with the Reader role, one with the Writer role, sharing the project's files and memory |

---

## 4. Architecture additions

New interfaces in `domain/interfaces.py` (small, one job each):

| Interface | First implementation | Used by |
|---|---|---|
| `DocumentWriter` | `DocxWriter` (python-docx / docxtpl), `XlsxWriter` (openpyxl) | Phase 11 |
| `Scanner` | `SemgrepScanner`, `BanditScanner`, `GitleaksScanner`, `OsvScanner` | Phase 13 |
| `WorkspaceFiles` | `LocalFolder` (reads and writes only inside the chosen folder) | Phases 12–13 |
| `Notifier` | Tauri notification (desktop), browser notification (website) | Phase 10 |

New services: `ProjectService`, `ProjectMemory`, `RoleService`, `NoteService`, `TaskService`,
`ReminderScheduler`, `TemplateService`, `JobQueue`, `ChangeSet` (approve / apply / undo).

**Database upgrades:** `db/migrations.py` already adds new columns. Phase 8 adds numbered
one-time steps (counted in SQLite's `user_version`) for changes a new column can't make, so every
later phase can change tables without losing chats. Chosen over Alembic: it is already in place,
much smaller, and adds nothing to package in the desktop app.

**Background jobs:** heavy jobs run one at a time. Phase 8 starts with a lock in
`IngestionService` (files are read in the order they arrive); it becomes one `JobQueue` when
scans (Phase 12) need the same turn-taking. Progress streams over SSE with the `progress` event.

---

## 5. Safety rules for folder access (Phases 12–13)

- The folder is picked with the desktop app's own folder dialog. The backend accepts only paths
  inside folders the user picked (an allow-list saved in settings).
- Refused: system folders (Windows, Program Files, the app's own data), paths with `..`, links
  that point outside the folder, files over the size limit, and binary files for editing.
- Reading needs no approval. **Every write is a change set:** the user sees a before/after diff
  per file, approves it, and the old version is copied to the app's backup folder first.
  "Undo" restores it. Nothing is deleted without a separate confirmation.
- Scan results and file contents never leave the computer unless the chat uses a Claude model.

---

## 6. Phased build plan

### Phase 8: Bulk import
- [x] Numbered one-time database steps; the first moves `active_file_id` onto each file
- [x] A chat holds many files (each file names its chat); importing adds, never replaces
- [x] Drop or pick many files (or a folder) at once; they are read one by one, status for each
- [x] Duplicates are skipped (same content hash); a total size limit per chat (a setting)
- [x] Retrieval searches all of the chat's files; Sources show file name and page
- [x] File list in the chat: remove one file, or all
- [x] Tests: 20-file import, duplicate, a failing file in the middle, per-file sources

### Phase 9: Projects and roles
- [x] Folders become projects: instructions, a default role, files, memory
- [x] `ProjectMemory`: learns facts about any topic from project chats; stored encrypted like the
      current memory; searched by embedding so only matching facts go in the prompt
- [x] Memory panel: list, edit, delete, pin, "open source chat"
- [x] Roles: built-in Tutor, Reader, Writer, Reviewer; copy and edit; pick per chat
- [x] Prompt text for roles and project memory lives in `prompts/`, built by `PromptBuilder`
- [x] Tests: a fact told in chat A is used in chat B of the same project, and not outside it

### Phase 10: Notes, tasks and reminders
- [x] Notes (Markdown, grammar pane works while typing) and tasks (due date, done) per project
- [x] Reminders: Windows notifications from the tray; missed ones shown at the next start
- [x] Optional "start with Windows" (off by default)
- [x] A Today view: due tasks and upcoming reminders across projects
- [x] Tests: scheduler fires on time, survives a restart, shows missed reminders

### Phase 11: Documents and templates
- [x] Letter editor (rich text) with the grammar pane checking what is typed (English only)
- [x] Upload a Word template with `{{placeholders}}`; the Writer role fills them, or the user does
- [x] Templates without placeholders: the user marks the fields once
- [x] Export Word and Excel (any mode); PDF through the desktop app's print-to-PDF
- [x] Tests: template filled correctly, export opens in Word / Excel, PDF made offline

### Phase 12: Folder workspace
- [x] Pick a folder (desktop); index it in the background with the job queue; skip ignored paths
      (`.git`, `node_modules`, build output)
- [x] Ask about the folder like a project's files; Sources show the file path and line
- [x] Change sets: the AI proposes edits, the user approves per file, backup first, undo
- [x] Tests: paths outside the folder refused, undo restores the file byte for byte

### Phase 13: Problem and security scan
- [x] Optional download of the scanners (Semgrep, Bandit, gitleaks, OSV-Scanner)
      (Bandit ships with the app; "Get scanners" downloads pinned gitleaks and OSV-Scanner
      releases and keeps them only if their SHA-256 matches; Semgrep is used if installed)
- [x] "Update security data" on demand; scans run offline after that
- [x] One report: problems by severity, file and line; the model explains each in plain words
      (all at once after the scan, by a local model; secrets' lines are never shown to it)
- [x] "Fix this" creates a change set (Phase 12) for the user to approve
- [x] Tests: a fixture folder with known problems is found; no false fix is applied unapproved

---

## 7. Testing matrix (additions)

| Area | Test | Pass criteria |
|---|---|---|
| Bulk import | 50 mixed files | All indexed or a clear error each; app stays responsive |
| Project memory | 10 facts told across 3 chats | Later questions use them; other projects never see them |
| Roles | Reader role, off-topic question | Answers only from files, like Document mode |
| Reminders | App closed at reminder time | Shown at the next start |
| Templates | 5 templates | Every placeholder filled; layout kept |
| Folder safety | `..`, links, system paths | 100% refused |
| Undo | 20 approved edits | Every file restored exactly |
| Scan | Fixture with known problems | Every known problem reported |
