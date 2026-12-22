import type {
  AnswerLanguage,
  AnswerLength,
  ClarityExtra,
} from "@/shared/types/api";

/** The body of POST /api/chat, as features/chat/api.ts sends it. */
export type ChatAsk = {
  conversation_id: string;
  message: string;
  language: AnswerLanguage | null;
  length: AnswerLength | null;
  simpler: boolean;
  extras: ClarityExtra[];
};

/** What the page around the demo can ask it to show (see scenes.ts). */
export type SceneId = "lesson" | "files" | "grammar" | "today" | "code";
export type SceneMessage = { type: "fused-demo:show"; scene: SceneId };
export type ReadyMessage = { type: "fused-demo:ready" };
