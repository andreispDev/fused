// DTO types that mirror backend/app/schemas. Keep both sides in sync.

/** GET /api/health */
export type HealthResponse = {
  ok: boolean;
  ollama: boolean;
};

export type MessageRole = "user" | "assistant" | "system";
export type ChatMode = "general" | "document";

/** A conversation without its messages (schemas/conversations.py ConversationOut). */
export type Conversation = {
  id: string;
  title: string;
  active_file_id: string | null;
  created_at: string;
  updated_at: string;
};

/** A file passage an answer came from (schemas/chat.py SourceOut). */
export type Source = {
  page: number;
  chunk_index: number;
  /** Similarity to the question, 0..1. */
  score: number;
  snippet: string;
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
  active_file: FileInfo | null;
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
export type ModelsResponse = { models: string[] };

/** schemas/settings.py LearningSettings */
export type LearningSettings = {
  level: "simple" | "standard" | "expert";
  theme: "auto" | "basketball" | "gaming" | "cooking" | "school" | "everyday" | "custom";
  custom_theme: string;
  length: "short" | "medium" | "detailed";
  quiz: boolean;
};

/** schemas/settings.py ModelSettings */
export type ModelSettings = {
  chat_model: string;
  general_temperature: number;
  doc_temperature: number;
  memory_messages: number;
  num_ctx: 2048 | 4096 | 8192 | 16384;
  keep_alive: "1m" | "5m" | "30m" | "always";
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
};

/** schemas/settings.py GrammarSettings */
export type GrammarSettings = {
  enabled: boolean;
  /** Wait this long after the last keystroke before checking (300–1500). */
  delay_ms: number;
  strictness: "basic" | "full";
  english_variant: "us" | "uk" | "ph";
};

/** GET /api/settings (defaults come from the backend, never from the frontend). */
export type UserSettings = {
  learning: LearningSettings;
  model: ModelSettings;
  document: DocumentSettings;
  grammar: GrammarSettings;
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
