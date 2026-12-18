import { postForStream, sendJson } from "../../shared/lib/http";
import { readSseMessages } from "../../shared/lib/sse";
import type { ChatStreamEvent, ClarityExtra, FollowUps } from "../../shared/types/api";
import type { ChatChoice } from "./chatChoicesStore";

/** How to ask again: "Explain simpler" and/or the extras ticked under "Make it clearer". */
export type AskAgain = {
  simpler?: boolean;
  extras?: ClarityExtra[];
  /** Answer from this one file of the chat only (e.g. "Summarize" on one file). */
  fileId?: string;
};

/** What to ask: the text, this chat's level/theme, and how to ask it again (if at all). */
export type ChatAsk = {
  message: string;
  choice: ChatChoice;
  simpler: boolean;
  extras: ClarityExtra[];
  fileId: string | null;
};

/** POST /api/chat and yield token / sources / progress / done / error events as they arrive. */
export async function* streamChat(
  conversationId: string,
  ask: ChatAsk,
  signal: AbortSignal,
): AsyncGenerator<ChatStreamEvent> {
  const body = {
    conversation_id: conversationId,
    message: ask.message,
    level: ask.choice.level ?? null,
    theme: ask.choice.theme ?? null,
    answer_format: ask.choice.format ?? null,
    language: ask.choice.language ?? null,
    length: ask.choice.length ?? null,
    simpler: ask.simpler,
    extras: ask.extras,
    file_id: ask.fileId,
  };
  const stream = await postForStream("/chat", body, signal);
  for await (const sse of readSseMessages(stream)) {
    const data = JSON.parse(sse.data) as object;
    yield { type: sse.event, ...data } as ChatStreamEvent;
  }
}

/** POST /api/chat/follow-ups: three "Ask next" questions for the latest answer. */
export function getFollowUps(conversationId: string): Promise<FollowUps> {
  return sendJson<FollowUps>("POST", "/chat/follow-ups", { conversation_id: conversationId });
}
