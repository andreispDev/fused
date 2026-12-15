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

/** One saved message (MessageOut). */
export type Message = {
  id: string;
  role: MessageRole;
  content: string;
  mode: ChatMode;
  created_at: string;
};

/** GET /api/conversations/{id} */
export type ConversationDetail = Conversation & { messages: Message[] };

/** Events of POST /api/chat (server-sent events). */
export type ChatStreamEvent =
  | { type: "token"; text: string }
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
  memory_messages: number;
  num_ctx: 2048 | 4096 | 8192 | 16384;
  keep_alive: "1m" | "5m" | "30m" | "always";
};

/** GET /api/settings (defaults come from the backend, never from the frontend). */
export type UserSettings = {
  learning: LearningSettings;
  model: ModelSettings;
};

/** PUT /api/settings body: any subset of any group. */
export type SettingsUpdate = { [Group in keyof UserSettings]?: Partial<UserSettings[Group]> };
