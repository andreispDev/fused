import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { isAbortError } from "../../../shared/lib/http";
import type { Progress, Source } from "../../../shared/types/api";
import {
  conversationKeys,
  isConversationMissing,
  useActiveConversation,
  useCreateConversation,
} from "../../conversations";
import { streamChat } from "../api";

export type ChatStreamState = {
  /** The chat this question belongs to (null until a new chat is created). */
  conversationId: string | null;
  /** The question being answered (shown until the saved history is reloaded). */
  pendingQuestion: string | null;
  answerSoFar: string;
  /** Passages of the file the answer came from (Document mode). */
  sources: Source[];
  /** How far a summary got, until its first words arrive. */
  progress: Progress | null;
  isStreaming: boolean;
  error: string | null;
};

const IDLE: ChatStreamState = {
  conversationId: null,
  pendingQuestion: null,
  answerSoFar: "",
  sources: [],
  progress: null,
  isStreaming: false,
  error: null,
};

const MISSING_CHAT_MESSAGE = "That chat was deleted. Send your message again to start a new chat.";

function errorText(error: unknown): string {
  if (isConversationMissing(error)) return MISSING_CHAT_MESSAGE;
  return error instanceof Error ? error.message : "Something went wrong.";
}

async function readAnswer(
  conversationId: string,
  question: string,
  signal: AbortSignal,
  setState: Dispatch<SetStateAction<ChatStreamState>>,
) {
  for await (const event of streamChat(conversationId, question, signal)) {
    if (event.type === "token") {
      setState((s) => ({ ...s, answerSoFar: s.answerSoFar + event.text }));
    } else if (event.type === "progress") {
      const { message, done, total } = event;
      setState((s) => ({ ...s, progress: { message, done, total } }));
    } else if (event.type === "sources") {
      setState((s) => ({ ...s, sources: event.sources }));
    } else if (event.type === "error") {
      setState((s) => ({ ...s, error: event.message }));
    }
  }
}

/** Send a message, stream the answer, stop it, then reload the saved history. */
export function useChatStream() {
  const queryClient = useQueryClient();
  const { activeId, setActiveId } = useActiveConversation();
  const { mutateAsync: createConversation } = useCreateConversation();
  const controllerRef = useRef<AbortController | null>(null);
  const [state, setState] = useState<ChatStreamState>(IDLE);

  const send = useCallback(
    async (question: string) => {
      if (controllerRef.current) return;
      const controller = new AbortController();
      controllerRef.current = controller;
      setState({ ...IDLE, conversationId: activeId, pendingQuestion: question, isStreaming: true });
      try {
        const conversationId = activeId ?? (await createConversation()).id;
        setState((s) => ({ ...s, conversationId }));
        setActiveId(conversationId);
        await readAnswer(conversationId, question, controller.signal, setState);
      } catch (error) {
        if (isConversationMissing(error)) setActiveId(null);
        if (!isAbortError(error)) setState((s) => ({ ...s, error: errorText(error) }));
      } finally {
        controllerRef.current = null;
        await queryClient.invalidateQueries({ queryKey: conversationKeys.all });
        setState((s) => ({ ...IDLE, conversationId: s.conversationId, error: s.error }));
      }
    },
    [activeId, createConversation, queryClient, setActiveId],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  // Only the chat that asked shows the streaming answer; other chats show their saved history.
  const isActiveChat = state.conversationId === activeId;
  return { ...state, isActiveChat, send, stop };
}
