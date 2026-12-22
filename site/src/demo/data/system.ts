// The demo's default settings (same as the app's) and its dashboard numbers.
import type {
  SystemStatus,
  UsageStats,
  UserSettings,
} from "@/shared/types/api";
import { dateOf } from "./time";

export const SETTINGS: UserSettings = {
  learning: {
    level: "simple",
    theme: "auto",
    custom_theme: "",
    length: "medium",
    answer_format: "auto",
    always_scenario: true,
    outline: true,
    quiz: true,
    glossary: false,
    answer_language: "auto",
    follow_ups: true,
    explain_simpler: true,
    emoji_headers: false,
  },
  model: {
    chat_model: "qwen3:4b-instruct",
    cloud_models: false,
    grammar_model: "",
    embedding_model: "nomic-embed-text",
    vision_model: "qwen2.5vl:3b",
    general_temperature: 0.6,
    doc_temperature: 0.1,
    memory_messages: 12,
    remember_me: true,
    num_ctx: 4096,
    keep_alive: "30m",
    stream: true,
  },
  document: {
    threshold: 0.45,
    top_k: 5,
    summary_style: "detailed",
    chunk_size: 800,
    show_sources: true,
    analogies: true,
    auto_delete_days: 0,
    max_chat_files_mb: 200,
  },
  grammar: {
    enabled: true,
    delay_ms: 600,
    strictness: "basic",
    english_variant: "us",
    check_mode: "typing",
    tone: "off",
    explain: true,
    check_answers: false,
    dictionary: [],
  },
  appearance: {
    font_size: "medium",
    reading_font: "default",
    line_spacing: "relaxed",
    grammar_pane: "right",
    read_aloud: false,
  },
};

const GB = 1024 ** 3;
const PER_DAY = [12, 18, 9, 22, 30, 14, 8, 26, 31, 19, 24, 35, 28, 21];
export const USAGE: UsageStats = {
  conversations: 41,
  folders: 3,
  files: 32,
  questions: 526,
  answers: 514,
  grammar_checks: 1109,
  questions_per_day: PER_DAY.map((count, i) => ({
    day: dateOf(i + 1 - PER_DAY.length),
    count,
  })),
  models: [
    {
      model: "qwen3:4b-instruct",
      calls: 1430,
      prompt_tokens: 2_310_000,
      output_tokens: 640_000,
      tokens_per_second: 38.4,
    },
    {
      model: "nomic-embed-text",
      calls: 2210,
      prompt_tokens: 1_120_000,
      output_tokens: 0,
      tokens_per_second: null,
    },
  ],
};
export const SYSTEM: SystemStatus = {
  cpu_percent: 23,
  memory_used: 9.4 * GB,
  memory_total: 16 * GB,
  disk_used: 212 * GB,
  disk_total: 476 * GB,
  app_memory: 0.42 * GB,
  ollama: {
    reachable: true,
    installed: [
      { name: "qwen3:4b-instruct", size_bytes: 2.5 * GB },
      { name: "nomic-embed-text", size_bytes: 0.27 * GB },
    ],
    loaded: [
      {
        name: "qwen3:4b-instruct",
        size_bytes: 3.4 * GB,
        vram_bytes: 3.1 * GB,
        expires_at: null,
      },
    ],
  },
};
