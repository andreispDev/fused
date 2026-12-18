// DTO types that mirror backend/app/schemas. Keep both sides in sync.

/** GET /api/health */
export type HealthResponse = {
  ok: boolean;
  ollama: boolean;
  /** The desktop app shows reminders from the tray, so the page doesn't. */
  desktop: boolean;
};

export type MessageRole = "user" | "assistant" | "system";
export type ChatMode = "general" | "document";

/** A conversation without its messages (schemas/conversations.py ConversationOut). */
export type Conversation = {
  id: string;
  title: string;
  pinned: boolean;
  folder_id: string | null;
  /** null = Tutor. */
  role_id: string | null;
  created_at: string;
  updated_at: string;
};

/** PATCH /api/conversations/{id} body; folder_id null = out of its folder. */
export type ConversationUpdate = {
  title?: string;
  pinned?: boolean;
  folder_id?: string | null;
  role_id?: string | null;
};

/** A sidebar folder (schemas/folders.py FolderOut). */
export type Folder = {
  id: string;
  name: string;
  created_at: string;
  /** What the project is for: sent with every message of its chats. */
  instructions: string;
  /** The role new chats in the project start with (null = Tutor). */
  default_role_id: string | null;
};

/** PUT /api/folders/{id}/project body. */
export type ProjectSettings = { instructions: string; default_role_id: string | null };

/** The built-in kinds of role (domain/enums.py RoleBase). */
export type RoleBase = "tutor" | "reader" | "writer" | "reviewer";

/** A chat role (schemas/roles.py RoleOut): built-in, or the user's own copy of one. */
export type Role = {
  id: string;
  name: string;
  base: RoleBase;
  instructions: string;
  answer_format: AnswerFormat | null;
  built_in: boolean;
};

/** POST / PATCH /api/roles body (schemas/roles.py RoleIn). */
export type RoleInput = {
  name: string;
  base: RoleBase;
  instructions: string;
  answer_format: AnswerFormat | null;
};

/** One thing a project remembers (schemas/project_memory.py FactOut). */
export type MemoryFact = {
  id: string;
  text: string;
  pinned: boolean;
  source_conversation_id: string | null;
  created_at: string;
};

/** A file passage an answer came from (schemas/chat.py SourceOut). */
export type Source = {
  page: number;
  chunk_index: number;
  /** Similarity to the question, 0..1. */
  score: number;
  snippet: string;
  /** Which file it is from (null in answers saved before a chat could hold several files). */
  file_id?: string | null;
  file_name?: string | null;
  /** A linked folder's text file: the first line of the passage's block (else null). */
  line?: number | null;
};

/** One saved message (MessageOut). */
export type Message = {
  id: string;
  role: MessageRole;
  content: string;
  mode: ChatMode;
  created_at: string;
  sources: Source[];
};

/** Lifecycle of an uploaded file (domain/enums.py FileStatus). */
export type FileStatus = "uploaded" | "parsing" | "indexing" | "ready" | "error";

/** GET /api/files/{id} (schemas/files.py FileInfo) */
export type FileInfo = {
  id: string;
  original_name: string;
  mime: string;
  size_bytes: number;
  page_count: number;
  chunk_count: number;
  status: FileStatus;
  error_msg: string | null;
  created_at: string;
};

/** POST /api/files/upload */
export type UploadResponse = { file_id: string; status: FileStatus };

/** GET /api/conversations/{id} */
export type ConversationDetail = Conversation & {
  messages: Message[];
  /** The files it answers from, in the order they were added (none = General mode). */
  files: FileInfo[];
};

/** Events of POST /api/chat (server-sent events). */
/** A step of a long job, e.g. "Summarizing section 3/8…" (done of total). */
export type Progress = { message: string; done: number; total: number };

export type ChatStreamEvent =
  | { type: "token"; text: string }
  | ({ type: "progress" } & Progress)
  | { type: "sources"; sources: Source[] }
  | { type: "done"; message_id: string | null; title: string | null }
  | { type: "error"; error: string; message: string };

/** GET /api/models */
/** schemas/models.py ModelsResponse */
export type ModelsResponse = {
  models: string[];
  /** Why Claude models are missing although they are turned on. */
  cloud_error: string | null;
};

/** schemas/cloud.py CloudKeyStatus: never the key itself, only its last characters. */
export type CloudKeyStatus = { saved: boolean; ending: string | null };

/** schemas/settings.py LearningSettings */
export type LearningSettings = {
  level: "simple" | "standard" | "expert";
  theme: "auto" | "basketball" | "gaming" | "cooking" | "school" | "everyday" | "custom";
  custom_theme: string;
  length: "short" | "medium" | "detailed";
  answer_format: "auto" | "lesson" | "plain";
  always_scenario: boolean;
  outline: boolean;
  quiz: boolean;
  glossary: boolean;
  answer_language: "auto" | "english" | "filipino" | "taglish" | "scenario_filipino";
  follow_ups: boolean;
  explain_simpler: boolean;
  emoji_headers: boolean;
};

export type ExplanationLevel = LearningSettings["level"];
export type ScenarioTheme = LearningSettings["theme"];
export type AnswerFormat = LearningSettings["answer_format"];
export type AnswerLanguage = LearningSettings["answer_language"];
export type AnswerLength = LearningSettings["length"];

/** schemas/settings.py ModelSettings */
export type ModelSettings = {
  chat_model: string;
  /** Opt-in: Claude models (Anthropic, over the internet) can be picked as the chat model. */
  cloud_models: boolean;
  /** Facts the user tells about themselves are kept for every new chat. */
  remember_me: boolean;
  /** "" = the chat model. */
  grammar_model: string;
  embedding_model: string;
  /** Reads pictures and scanned PDF pages. */
  vision_model: string;
  general_temperature: number;
  doc_temperature: number;
  memory_messages: number;
  num_ctx: 2048 | 4096 | 8192 | 16384;
  keep_alive: "1m" | "5m" | "30m" | "always";
  stream: boolean;
};

export type SummaryStyle = "short" | "detailed" | "bullets";

/** schemas/settings.py DocumentSettings */
export type DocumentSettings = {
  /** Relevance threshold 0.2–0.8: below it Document mode refuses without asking the model. */
  threshold: number;
  /** Passages read per question, 3–10. */
  top_k: number;
  /** How "Summarize" writes ("Key points" are always bullets). */
  summary_style: SummaryStyle;
  chunk_size: 500 | 800 | 1200;
  show_sources: boolean;
  analogies: boolean;
  /** 0 = never. */
  auto_delete_days: 0 | 1 | 7 | 30;
  /** Total size of one chat's files, 25–1000 MB. */
  max_chat_files_mb: number;
};

/** schemas/settings.py GrammarSettings */
export type GrammarSettings = {
  enabled: boolean;
  /** Wait this long after the last keystroke before checking (300–1500). */
  delay_ms: number;
  strictness: "basic" | "full";
  english_variant: "us" | "uk" | "ph";
  check_mode: "typing" | "button" | "before_send";
  tone: "off" | "formal" | "casual" | "friendly";
  explain: boolean;
  check_answers: boolean;
  /** Words the checker leaves alone (names, slang). */
  dictionary: string[];
};

/** schemas/settings.py AppearanceSettings (the light/dark theme is kept by the browser). */
export type AppearanceSettings = {
  font_size: "small" | "medium" | "large" | "xlarge";
  reading_font: "default" | "dyslexic";
  line_spacing: "normal" | "relaxed";
  grammar_pane: "right" | "bottom" | "hidden";
  read_aloud: boolean;
};

/** GET /api/settings (defaults come from the backend, never from the frontend). */
export type UserSettings = {
  learning: LearningSettings;
  model: ModelSettings;
  document: DocumentSettings;
  grammar: GrammarSettings;
  appearance: AppearanceSettings;
};

/** PUT /api/settings body: any subset of any group. */
export type SettingsUpdate = { [Group in keyof UserSettings]?: Partial<UserSettings[Group]> };

/** One fix: replace text.slice(start, end) (=== original) with suggestion. */
export type GrammarIssue = {
  original: string;
  suggestion: string;
  reason: string;
  start: number;
  end: number;
};

/** POST /api/grammar/check. enabled=false: turned off, or not English (language says which).
 * corrected=null with enabled=true: too short to check yet. */
export type GrammarCheck = {
  enabled: boolean;
  language: string | null;
  corrected: string | null;
  issues: GrammarIssue[];
};

/** POST /api/grammar/explain: one plain-words reason per fix, asked after the check. */
export type GrammarReasons = { reasons: string[] };

/** POST /api/grammar/rewrite: better ways to say the message. */
export type RewriteStyle = "fluent" | "standard" | "professional";
export type Rewrites = { enabled: boolean; rewrites: { style: RewriteStyle; text: string }[] };

/** POST /api/chat/follow-ups */
export type FollowUps = { questions: string[] };

/** POST /api/files/reindex */
export type ReindexResult = { queued: number };

/** Questions asked on one local day (schemas/dashboard.py DayCountOut). */
export type DayCount = { day: string; count: number };

/** Totals for one model (ModelUsageOut). */
export type ModelUsage = {
  model: string;
  calls: number;
  prompt_tokens: number;
  output_tokens: number;
  tokens_per_second: number | null;
};

/** GET /api/dashboard/usage (UsageOut). */
export type UsageStats = {
  conversations: number;
  folders: number;
  files: number;
  questions: number;
  answers: number;
  grammar_checks: number;
  questions_per_day: DayCount[];
  models: ModelUsage[];
};

/** A model Ollama has in memory (LoadedModelOut). */
export type LoadedModel = {
  name: string;
  size_bytes: number;
  vram_bytes: number;
  expires_at: string | null;
};

/** GET /api/dashboard/system (SystemOut). Sizes in bytes. */
export type SystemStatus = {
  cpu_percent: number;
  memory_used: number;
  memory_total: number;
  disk_used: number;
  disk_total: number;
  app_memory: number;
  ollama: {
    reachable: boolean;
    installed: { name: string; size_bytes: number }[];
    loaded: LoadedModel[];
  };
};

/** GET /api/lock (schemas/lock.py LockStatusOut). */
export type LockStatus = { enabled: boolean; locked: boolean };

/** schemas/search.py SearchHit: a message containing every searched word. */
export type SearchHit = {
  conversation_id: string;
  conversation_title: string;
  message_id: string;
  role: MessageRole;
  snippet: string;
  created_at: string;
};

/** schemas/search.py SearchResponse */
export type SearchResponse = { hits: SearchHit[]; has_more: boolean };

/** schemas/memory.py MemoryOut: what the app remembers about the user across chats. */
export type MemoryOut = { facts: string[] };

/** domain/enums.py ClarityExtra: what can be added when an answer is explained again. */
export type ClarityExtra = "scenario" | "table" | "steps" | "examples" | "quiz";

/** A Markdown note in a project (schemas/planner.py NoteOut). */
export type Note = {
  id: string;
  project_id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type Repeat = "none" | "daily" | "weekly";

/** A task with its reminder (schemas/planner.py TaskOut). Times are ISO strings in UTC. */
export type Task = {
  id: string;
  project_id: string;
  title: string;
  done: boolean;
  /** "2026-12-18" */
  due_date: string | null;
  remind_at: string | null;
  repeat: Repeat;
  reminded: boolean;
  reminder_missed: boolean;
  created_at: string;
};

/** POST /api/folders/{id}/tasks body; PATCH sends any part of it (null clears a date). */
export type TaskInput = {
  title: string;
  due_date?: string | null;
  remind_at?: string | null;
  repeat?: Repeat;
  done?: boolean;
};

/** A reminder to show now (schemas/planner.py ReminderOut). */
export type Reminder = {
  task_id: string;
  project_id: string;
  title: string;
  remind_at: string;
  /** Its time passed while the app was closed. */
  missed: boolean;
};

/** GET /api/today */
export type Today = {
  overdue: Task[];
  due_today: Task[];
  upcoming_reminders: Task[];
  missed_reminders: Task[];
};

/** A letter from the rich-text editor (schemas/documents.py LetterOut). */
export type Letter = {
  id: string;
  title: string;
  html: string;
  created_at: string;
  updated_at: string;
};

/** An uploaded Word template and the fields it asks for. */
export type DocTemplate = {
  id: string;
  name: string;
  fields: string[];
  created_at: string;
};

export type DocRun = { text: string; bold?: boolean; italic?: boolean; underline?: boolean };

/** One block of a document to export as Word (schemas/documents.py BlockIn). */
export type DocBlock = {
  kind: "heading" | "paragraph" | "bullet" | "number" | "quote" | "code" | "table";
  runs?: DocRun[];
  level?: number;
  rows?: string[][];
};

/** A project's folder on this computer (GET /api/folders/{id}/workspace). */
export type LinkedFolder = {
  path: string;
  linked_at: string;
  indexed_at: string | null;
  skipped: number;
  total: number;
  ready: number;
  failed: number;
};

/** One readable file of the linked folder. */
export type FolderFile = {
  id: string;
  /** Relative to the folder, with forward slashes. */
  path: string;
  size_bytes: number;
  status: FileStatus;
  /** Text files can be changed; documents are only read. */
  editable: boolean;
  error_msg: string | null;
};

export type ChangeStatus = "proposed" | "applied" | "rejected" | "undone";

/** One file's proposed change, as a unified diff. */
export type FileChange = {
  id: string;
  path: string;
  status: ChangeStatus;
  /** Lines starting with " ", "-", "+" or "@@". */
  diff: string[];
  added: number;
  removed: number;
};

/** Changes proposed for one request. */
export type ChangeSet = {
  id: string;
  request: string;
  summary: string;
  created_at: string;
  changes: FileChange[];
};

/** Problem and security scans of a linked folder (mirrors backend schemas/scans.py). */
export type Severity = "high" | "medium" | "low";
export type ScanStatus = "running" | "explaining" | "done" | "failed";

export type ScannerInfo = { name: string; purpose: string; ready: boolean; missing: string | null };
export type Scanners = { scanners: ScannerInfo[]; can_download: boolean };

export type Finding = {
  id: string;
  scanner: string;
  rule: string;
  severity: Severity;
  path: string;
  line: number | null;
  title: string;
  detail: string;
  fix_hint: string;
  explanation: string;
  can_fix: boolean;
};

export type Scan = {
  id: string;
  started_at: string;
  status: ScanStatus;
  scanners: string[];
  notes: string[];
  counts: Record<Severity, number>;
  findings: Finding[];
};
