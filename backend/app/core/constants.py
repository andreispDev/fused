"""Fixed values used across the app. Change them here, nowhere else."""

API_PREFIX = "/api"

# Document mode refusal (CLAUDE.md hard rule 2). Never write this string anywhere else.
NOT_IN_DOCUMENT = "This information is not in the document."
# Chat memory: older answers are cut to their start (the Quick Answer), so long chats keep more
# of what was said inside the context window. The newest answer stays whole.
HISTORY_OLD_ANSWER_CHARS = 700
HISTORY_CUT_MARKER = " [… rest of this earlier answer left out]"
# Document mode: earlier questions of the chat help with follow-ups ("and the second one?").
DOCUMENT_EARLIER_QUESTIONS = 2
# Some embedding models are trained to be told that a text is a search question; questions then
# match the right passages more closely (files are stored without it, and still match).
EMBED_QUERY_PREFIXES = {"nomic-embed-text": "search_query: "}
VAGUE_FOLLOW_UP_MAX_WORDS = 8  # "explain that more" is searched with the question before it
FILE_STILL_INDEXING_MESSAGE = "The file is still being read. Ask again in a moment."
FILE_FAILED_MESSAGE = (
    "This file couldn't be read. Remove it to chat normally, or attach another file."
)
SOURCE_SNIPPET_CHARS = 600  # enough of a passage to check the answer against it

# Storage
SQLITE_FILENAME = "app.db"

# Conversations
DEFAULT_CONVERSATION_TITLE = "New chat"
MAX_TITLE_LENGTH = 60
MAX_FOLDER_NAME_LENGTH = 40
MAX_CHAT_MESSAGE_CHARS = 20_000
TITLE_TEMPERATURE = 0.2
TITLE_MAX_TOKENS = 24  # a 2-6 word title; stops a chatty model from writing a paragraph
TITLE_SOURCE_MAX_CHARS = 500
FOLLOW_UP_COUNT = 3
FOLLOW_UP_SOURCE_MAX_CHARS = 3000  # enough of the answer to see its topic, quick to read
FOLLOW_UP_TEMPERATURE = 0.5
FOLLOW_UP_MAX_TOKENS = 160
FOLLOW_UP_MAX_CHARS = 120

# Ollama
OLLAMA_TAGS_PATH = "/api/tags"
OLLAMA_PS_PATH = "/api/ps"
OLLAMA_CHAT_PATH = "/api/chat"
OLLAMA_CONNECT_TIMEOUT_SECONDS = 5.0
# Long: on a CPU a model can take minutes before its first word, more if answers are queued.
OLLAMA_READ_TIMEOUT_SECONDS = 600.0
OLLAMA_HEALTH_TIMEOUT_SECONDS = 2.0
OLLAMA_KEEP_ALIVE_FOREVER = -1
OLLAMA_UNAVAILABLE_MESSAGE = "Ollama is not running. Start the Ollama app or run `ollama serve`."
OLLAMA_TIMEOUT_MESSAGE = (
    "The model took too long to answer. It may be busy with another answer, or too big "
    "for this computer. Try again, or pick a smaller model in Settings."
)

# Code, config and web files are read as plain text.
CODE_EXTENSIONS = (
    ".json", ".html", ".htm", ".xml", ".css", ".js", ".jsx", ".ts", ".tsx", ".py", ".java",
    ".c", ".h", ".cpp", ".cs", ".go", ".rs", ".rb", ".php", ".kt", ".swift", ".sql", ".sh",
    ".ps1", ".bat", ".yaml", ".yml", ".toml", ".ini", ".cfg", ".log",
)  # fmt: skip
# Pictures are read by a vision model (it copies the text in them and describes the rest).
IMAGE_MIMES: dict[str, str] = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".bmp": "image/bmp",
    ".webp": "image/webp",
}
# Files: extension -> MIME types browsers send for it. The only allow-list.
# Empty / octet-stream are accepted for plain-text types because Windows often sends those.
_ANY_TEXT = ("text/plain", "application/octet-stream", "")
# Browsers guess these from the extension, and not always the same way (".ts" can even come
# as a video type), so a code file may arrive as any of them.
_CODE_MIMES = (
    "text/html", "text/xml", "text/css", "text/javascript", "text/x-python", "text/x-sh",
    "text/x-java-source", "text/x-c", "text/x-csrc", "text/x-c++src", "text/x-csharp",
    "text/yaml", "text/x-yaml", "application/json", "application/xml", "application/javascript",
    "application/x-javascript", "application/x-sh", "application/x-yaml", "application/toml",
    "application/sql", "application/x-sql", "application/x-python-code", "video/mp2t",
    "text/x-log", *_ANY_TEXT,
)  # fmt: skip
ALLOWED_FILE_TYPES: dict[str, tuple[str, ...]] = {
    ".pdf": ("application/pdf",),
    ".docx": ("application/vnd.openxmlformats-officedocument.wordprocessingml.document",),
    ".txt": _ANY_TEXT,
    ".md": ("text/markdown", "text/x-markdown", *_ANY_TEXT),
    ".csv": ("text/csv", "application/vnd.ms-excel", *_ANY_TEXT),
    ".xlsx": ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",),
    ".pptx": ("application/vnd.openxmlformats-officedocument.presentationml.presentation",),
    **{ext: _CODE_MIMES for ext in CODE_EXTENSIONS},
    **{ext: (mime, "application/octet-stream", "") for ext, mime in IMAGE_MIMES.items()},
}
# Claude models (Anthropic, cloud). Off until the user turns them on in Settings.
DEFAULT_CHAT_MODEL = "qwen3:4b-instruct"
CLOUD_MODEL_PREFIX = "claude-"  # a model whose name starts with this goes to Anthropic
# Room for the model's own thinking plus the answer; reply length is set by the prompt.
CLAUDE_MAX_TOKENS = 16000
# On a safety decline these models re-run the request on a fallback model (opt-in beta).
CLAUDE_FALLBACK_BETA = "server-side-fallback-2026-07-01"
CLAUDE_FALLBACK_MODELS = frozenset(
    {
        "claude-fable-5-2",
        "claude-fable-5-1",
        "claude-opus-5-5",
        "claude-opus-5",
        "claude-sonnet-5-5",
    }
)
CLAUDE_REFUSAL_MESSAGE = "Claude declined to answer this. Try asking it another way."
CLOUD_DISABLED_MESSAGE = (
    'Claude models are turned off. Turn on "Allow Claude models" in Settings → Model, '
    "or pick a local model."
)
CLOUD_SIGN_IN_MESSAGE = (
    "Claude couldn't sign in. Save an Anthropic API key in Settings → Model "
    "(or sign in once with `ant auth login`)."
)
ANTHROPIC_KEY_NAME = "anthropic_api_key"
SECRET_KEY_PREFIX = "secret."  # setting rows holding a secret, never sent to the screen
API_KEY_HINT_CHARS = 4  # how many last characters of a saved key the screen may show
CLOUD_UNREACHABLE_MESSAGE = "Can't reach Anthropic. Check your internet connection."
CLOUD_BUSY_MESSAGE = "Claude is busy right now (rate limit). Wait a minute and try again."

# Memory across chats: short facts the user told about themselves
USER_MEMORY_KEY_NAME = "user_memory"  # stored as a secret (encrypted while the lock is on)
MEMORY_MAX_FACTS = 20
MEMORY_FACT_MAX_CHARS = 200
MEMORY_TEMPERATURE = 0.0
MEMORY_MAX_TOKENS = 600

# Document mode check: numbers and sentences of an answer that the file's passages don't have
GROUNDING_MIN_SENTENCE_WORDS = 8  # shorter sentences say too little to judge
GROUNDING_MIN_WORD_OVERLAP = 0.4  # below this share of words found in the passages: flagged
GROUNDING_QUOTE_CHARS = 120
_COMMON_WORDS = (
    "a an and are as at be because been but by can could did do does for from had has have "
    "he her him his how i if in into is it its just like may me might more most must my no "
    "not of on one only or our out over own same she should so some such than that the "
    "their them then there these they this those through to too under up very was we were "
    "what when where which while who why will with would you your yes also about after "
    "again all any before both each few here other once well"
)
GROUNDING_STOP_WORDS = frozenset(_COMMON_WORDS.split())  # too common to say what a sentence means
UNSUPPORTED_NOTE_TITLE = (
    "\n\n> **Double-check:** these were not found in the document, so they may be wrong.\n"
)
UNSUPPORTED_NUMBER_LINE = "> - Number: **{number}**"
UNSUPPORTED_CLAIM_LINE = '> - "{sentence}"'

# "Explain this": a word or phrase the user highlighted, explained in a small window
EXPLAIN_TERM_MAX_CHARS = 120
EXPLAIN_CONTEXT_MAX_CHARS = 600
EXPLAIN_TEMPERATURE = 0.3
EXPLAIN_MAX_TOKENS = 450

# Search in chats
SEARCH_MIN_CHARS = 2
SEARCH_MAX_CHARS = 200
SEARCH_MAX_RESULTS = 50
SEARCH_SNIPPET_CHARS = 160  # text shown around the first match

# Vision: pictures and scanned PDF pages
VISION_MODEL = "qwen2.5vl:3b"
VISION_MAX_PAGES = 30  # scanned PDF pages read per file (each takes several seconds)
VISION_MAX_SIDE_PX = 1600  # bigger pictures are scaled down: enough to read text, much faster
SCAN_RENDER_DPI = 150
VISION_MAX_TOKENS = 1500
VISION_TEMPERATURE = 0.1
NO_TEXT_IN_IMAGE_MESSAGE = "The vision model found nothing to read or describe in this picture."
UPLOADS_DIRNAME = "uploads"
UPLOAD_READ_BYTES = 1024 * 1024  # read uploads 1 MB at a time to enforce the size limit early
TABLE_ROWS_PER_PAGE = 50  # CSV/XLSX rows per "page" (rendered as one Markdown table)
NO_TEXT_PDF_MESSAGE = "This PDF has no text, not even when read as pictures."
NO_TEXT_MESSAGE = "This file has no text to read."
UNREADABLE_FILE_MESSAGE = "Couldn't read this file. It may be damaged or password-protected."
INTERRUPTED_INDEXING_MESSAGE = "Indexing was interrupted (the app was closed). Upload it again."

# Chunking (sizes in tokens, estimated as characters / 4)
CHARS_PER_TOKEN = 4
CHUNK_OVERLAP_TOKENS = 100

# Embeddings and vector store
EMBEDDING_MODEL = "nomic-embed-text"
OLLAMA_EMBED_PATH = "/api/embed"
EMBED_BATCH_SIZE = 32
CHROMA_DIRNAME = "chroma"
CHROMA_COLLECTION = "documents"

# Intent: only short requests count as a whole-document job; a longer message that merely
# mentions "summary" ("what does the summary on page 3 say about X?") is a question.
INTENT_MAX_WORDS = 12

# Whole-document summaries (map-reduce)
SUMMARY_SECTION_TOKENS = 3000  # text per map call; fits the default 8k context with room to spare
SUMMARY_MAP_CONCURRENCY = 2  # parallel map calls: more just queue up on one local GPU
SUMMARY_SECTION_PROGRESS = "Summarizing section {done}/{total}…"
SUMMARY_COMBINE_PROGRESS = "Combining the section summaries…"
TABLES_SECTION_PROGRESS = "Looking for tables in section {done}/{total}…"
NO_TABLES_MESSAGE = "I didn't find any tables in this document."

# Grammar (English only, CLAUDE.md hard rule 4)
GRAMMAR_MIN_WORDS = 3  # shorter text is too little to tell the language or check grammar
# Turn grammar off only when the detector is at least this sure the text is NOT English.
# Measured: English sentences 0.5-0.8, Tagalog 0.9, Spanish 0.6; unsure text (< 0.4) is checked.
GRAMMAR_MIN_CONFIDENCE = 0.4
# Languages the detector chooses between (ISO 639-1). Fewer languages = surer guesses.
GRAMMAR_LANGUAGES = ("en", "tl", "es", "fr", "de", "pt", "it", "id", "ja", "zh", "ko")
GRAMMAR_TEMPERATURE = 0.0
GRAMMAR_CACHE_SIZE = 200
MAX_GRAMMAR_EXPLAIN_CHANGES = 30  # more fixes than this is a rewrite, not a list to explain
# Token budget (services/token_budget.py). Measured on qwen3: about 4.2 characters per token
# for English; 3.5 leaves room for Filipino, code and emoji, which use more tokens.
PROMPT_CHARS_PER_TOKEN = 3.5  # stricter than CHARS_PER_TOKEN: overflowing costs more than a cut
MESSAGE_OVERHEAD_TOKENS = 4  # the role markers Ollama adds around every message
ANSWER_TOKEN_RESERVE = 2048  # room left for the answer itself (a detailed lesson)
ANSWER_RESERVE_MAX_SHARE = 4  # ...but never more than a quarter of a small context window
TRIMMED_TEXT_MARKER = "\n\n[... middle of a long message left out ...]\n\n"
DATE_EXAMPLE_YEAR = 2020  # the worked "how long ago" example in the General prompt
REWRITE_MAX_CHARS = 1500  # rewrites are for a message, not a whole document
REWRITE_TEMPERATURE = 0.4  # a little freedom, so the three versions really differ
REWRITE_MAX_TOKENS = 900
MAX_DICTIONARY_WORDS = 200
AUTO_DELETE_CHECK_SECONDS = 3600  # how often old uploads are looked for while the app runs
MAX_DICTIONARY_WORD_CHARS = 40
# A suggestion's "original" that isn't found exactly is matched approximately (difflib ratio).
GRAMMAR_MATCH_MIN_RATIO = 0.6
# Shown for a change the model made in "corrected" but didn't explain in its issues.
GRAMMAR_UNEXPLAINED_REASON = "A small fix to spelling, capitals or punctuation."

# Streaming
INTERNAL_ERROR_MESSAGE = "Something went wrong on the server. Please try again."

# Dashboard
DASHBOARD_DAYS = 14  # how many days the "messages per day" chart shows
NANOSECONDS_PER_MS = 1_000_000  # Ollama reports durations in nanoseconds

# Security
# A generous per-client budget: typing with live grammar checks is ~100 requests a minute.
# Requests that change something: refused when another website's page sends them.
STATE_CHANGING_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})
RATE_LIMIT_REQUESTS = 600
RATE_LIMIT_WINDOW_SECONDS = 60
SECURITY_HEADERS: dict[str, str] = {
    "X-Content-Type-Options": "nosniff",  # never guess a file type from its content
    "X-Frame-Options": "DENY",  # no other page may frame the API
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",  # JSON only
    "Cache-Control": "no-store",  # chats are private: don't keep them in the browser cache
}
# The desktop app serves the screens too. They may load files from this server only.
UI_SECURITY_HEADERS: dict[str, str] = {
    **SECURITY_HEADERS,
    "Content-Security-Policy": (
        "default-src 'self'; img-src 'self' data: blob:; object-src 'none'; "
        "base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    ),
}
DESKTOP_HOST = (
    "127.0.0.1"  # never 0.0.0.0: the desktop server must not be reachable from the network
)
SIGNATURE_BYTES = 1024  # enough to check the type and spot binary bytes in a "text" file
# File types whose first bytes are fixed. DOCX and XLSX are ZIP files.
FILE_SIGNATURES: dict[str, tuple[bytes, ...]] = {
    ".pdf": (b"%PDF-",),
    ".docx": (b"PK\x03\x04",),
    ".xlsx": (b"PK\x03\x04",),
    ".pptx": (b"PK\x03\x04",),
    ".png": (b"\x89PNG\r\n\x1a\n",),
    ".jpg": (b"\xff\xd8\xff",),
    ".jpeg": (b"\xff\xd8\xff",),
    ".gif": (b"GIF87a", b"GIF89a"),
    ".bmp": (b"BM",),
    ".webp": (b"RIFF",),  # "RIFF....WEBP"; Pillow refuses any other RIFF file
}

# App lock (PIN). scrypt makes each PIN guess slow (~0.1 s) and memory-hungry (32 MB).
PIN_PATTERN = r"^[0-9]{4,12}$"
MAX_PIN_ATTEMPTS = 5  # wrong PINs in a row before a pause
PIN_LOCKOUT_SECONDS = 30
AUTO_LOCK_SECONDS = 15 * 60  # lock again after this long with no requests
SCRYPT_N = 2**15
SCRYPT_R = 8
SCRYPT_P = 1
SCRYPT_MAX_MEMORY = 64 * 1024 * 1024
KEY_BYTES = 32  # AES-256
SALT_BYTES = 16
NONCE_BYTES = 12  # the AES-GCM standard
ENCRYPTED_PREFIX = "enc:v1:"  # marks an encrypted value, so plain older rows still read
UNREADABLE_PLACEHOLDER = "(encrypted)"  # shown for data that can't be decrypted any more


# Roles (Phase 9). A Reader chat answers only from files, so without any it says so.
READER_NEEDS_FILES_MESSAGE = (
    "This chat has the Reader role: it answers only from files. "
    "Attach files to the chat, or add them to its project in Project settings."
)
MAX_ROLE_NAME_LENGTH = 40
MAX_INSTRUCTIONS_LENGTH = 2000

# Project memory (Phase 9).
CHROMA_FACTS_COLLECTION = "project_memory"
PROJECT_MAX_FACTS = 300  # per project; past it, new facts are not learned
PROJECT_FACTS_ALL = 8  # a project with this many facts or fewer gives the model all of them
PROJECT_FACTS_TOP_K = 6  # otherwise the pinned ones, plus this many that match the question
PROJECT_FACT_MIN_SCORE = 0.5  # how close a fact must be to the question to be used
PROJECT_FACTS_SHOWN_TO_LEARNER = 8  # known facts the learning step sees, to update or remove
PROJECT_FACT_MAX_CHARS = 300

# Notes, tasks and reminders (Phase 10).
MAX_NOTE_LENGTH = 100_000  # characters of Markdown in one note
MAX_TASK_TITLE_LENGTH = 200
UNTITLED_NOTE = "Untitled note"
LOCKED_REMINDER_TITLE = "A reminder (unlock the app to see it)"
REMINDER_MISSED_AFTER_MINUTES = 5  # shown later than this = the app was closed at that time
UPCOMING_REMINDER_DAYS = 7  # the Today view lists reminders this many days ahead

# Documents and templates (Phase 11)
TEMPLATES_DIRNAME = "templates"
TEMPLATE_EXTENSION = ".docx"
MAX_LETTER_HTML = 500_000
MAX_DOCUMENT_TITLE = 120
UNTITLED_LETTER = "Untitled letter"
MAX_FIELD_NAME = 40
MAX_FIELD_VALUE = 5_000
MAX_FIELDS = 100
MAX_EXPORT_BLOCKS = 5_000
MAX_EXPORT_CELLS = 50_000
MAX_FILL_REQUEST = 4_000
TEMPLATE_SUGGEST_TEMPERATURE = 0.2
TEMPLATE_SUGGEST_MAX_TOKENS = 1_200

# A folder on this computer linked to a project (Phase 12). Read in place, never copied.
WORKSPACE_MAX_FILES = 500  # indexed per folder; the rest are counted as skipped
WORKSPACE_MAX_FILE_BYTES = 1_000_000
WORKSPACE_LINES_PER_SECTION = 40  # a text file's "page" is a block of lines, numbered by its first
WORKSPACE_SKIP_DIRS = frozenset(
    {
        ".git", ".hg", ".svn", "node_modules", ".venv", "venv", "env", "__pycache__", "dist",
        "build", "out", "target", ".next", ".nuxt", ".idea", ".vscode", ".mypy_cache",
        ".pytest_cache", ".ruff_cache", ".tox", "coverage", "bin", "obj",
    }
)  # fmt: skip
# Never read, indexed or sent to a model: keys, passwords, tokens.
WORKSPACE_SECRET_NAMES = (
    ".env", ".env.*", "*.pem", "*.key", "*.pfx", "*.p12", "*.kdbx", "id_rsa*", "id_ed25519*",
    "id_ecdsa*", "credentials.json", "secrets.*", ".npmrc", ".pypirc", ".netrc",
)  # fmt: skip
WORKSPACE_TEXT_EXTENSIONS = (".txt", ".md", ".csv", *CODE_EXTENSIONS)  # by line; editable
WORKSPACE_EXTENSIONS = (*WORKSPACE_TEXT_EXTENSIONS, ".pdf", ".docx", ".pptx", ".xlsx")
GITIGNORE_NAME = ".gitignore"
BACKUPS_DIRNAME = "backups"  # the old version of every changed file, for Undo
MAX_WORKSPACE_PATH = 400
MAX_CHANGE_FILES = 3  # a small model edits a few files well, not many
MAX_CHANGE_CHARS = 12_000  # of all the chosen files together
MAX_CHANGE_REQUEST = 2_000
CHANGE_NUM_CTX = 8192  # the files and the edits must fit together
CHANGE_MAX_TOKENS = 2048
CHANGE_TEMPERATURE = 0.1
CHANGE_DIFF_CONTEXT = 2  # unchanged lines shown around each change

# Problem and security scans (Phase 13). Downloads happen only when the user asks.
TOOLS_DIRNAME = "tools"
SCAN_TOOL_TIMEOUT_SECONDS = 600
TOOL_DOWNLOAD_TIMEOUT_SECONDS = 300
MAX_TOOL_DOWNLOAD_BYTES = 120_000_000
MAX_FINDINGS = 200  # the report keeps the worst ones
SCAN_EXPLAIN_TEMPERATURE = 0.2
SCAN_EXPLAIN_MAX_TOKENS = 220
SCAN_CODE_CONTEXT_LINES = 3  # lines around a problem shown to the model
# Fixed versions from the official GitHub releases; a file is used only if its SHA-256 matches.
GITLEAKS_DOWNLOAD = (
    "https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_windows_x64.zip",
    "d29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e",
)
OSV_SCANNER_DOWNLOAD = (
    "https://github.com/google/osv-scanner/releases/download/v2.8.0/osv-scanner_windows_amd64.exe",
    "ab2fb619a98d3288f99d275e4076054abf70d0acdc79b27a88c083533d2aed47",
)
SEMGREP_RULES_URL = "https://semgrep.dev/c/p/default"  # rules only; Semgrep's usage data stays off
MAX_SEMGREP_RULES_BYTES = 20_000_000
