import { postForStream } from "../../shared/lib/http";
import { readSseMessages } from "../../shared/lib/sse";
import type { ChatStreamEvent } from "../../shared/types/api";

/** POST /api/chat and yield token / sources / done / error events as they arrive. */
export async function* streamChat(
  conversationId: string,
  message: string,
  signal: AbortSignal,
): AsyncGenerator<ChatStreamEvent> {
  const body = { conversation_id: conversationId, message };
  const stream = await postForStream("/chat", body, signal);
  for await (const sse of readSseMessages(stream)) {
    const data = JSON.parse(sse.data) as object;
    yield { type: sse.event, ...data } as ChatStreamEvent;
  }
}
