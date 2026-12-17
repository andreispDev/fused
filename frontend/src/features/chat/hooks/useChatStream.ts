import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { ApiError, isAbortError } from "../../../shared/lib/http";
import type { Progress, Source } from "../../../shared/types/api";
import {
  conversationKeys,
  isConversationMissing,
  useActiveConversation,
  useCreateConversation,
} from "../../conversations";
import { streamChat, type AskAgain, type ChatAsk } from "../api";
import { choiceFor, useChatChoices } from "../chatChoicesStore";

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
const LOST_CONNECTION_MESSAGE =
  "The connection to the server was lost before the answer finished. " +
  "What arrived is saved. Ask again to get the rest.";

function errorText(error: unknown): string {
  if (isConversationMissing(error)) return MISSING_CHAT_MESSAGE;
  if (error instanceof ApiError) return error.message;
  // fetch's reader throws a plain TypeError when the stream breaks (server stopped, sleep).
  if (error instanceof TypeError) return LOST_CONNECTION_MESSAGE;
  return error instanceof Error ? error.message : "Something went wrong.";
}

async function readAnswer(
  conversationId: string,
  ask: ChatAsk,
  signal: AbortSignal,
  setState: Dispatch<SetStateAction<ChatStreamState>>,
) {
  let isFinished = false; // a stream that ends without `done` or `error` was cut off
  for await (const event of streamChat(conversationId, ask, signal)) {
    if (event.type === "done" || event.type === "error") isFinished = true;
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
  if (!isFinished && !signal.aborted) throw new Error(LOST_CONNECTION_MESSAGE);
}

/** Send a message, stream the answer, stop it, then reload the saved history. */
export function useChatStream() {
  const queryClient = useQueryClient();
  const { activeId, setActiveId } = useActiveConversation();
  const { mutateAsync: createConversation } = useCreateConversation();
  const controllerRef = useRef<AbortController | null>(null);
  const [state, setState] = useState<ChatStreamState>(IDLE);
  const { choices, adopt } = useChatChoices();

  /** Ask a question; `again` re-asks it simpler and/or with ticked extras (table, scenario...). */
  const send = useCallback(
    async (question: string, { simpler = false, extras = [], fileId }: AskAgain = {}) => {
      if (controllerRef.current) return;
      const controller = new AbortController();
      controllerRef.current = controller;
      setState({ ...IDLE, conversationId: activeId, pendingQuestion: question, isStreaming: true });
      try {
        const choice = choiceFor(choices, activeId);
        const ask = { message: question, choice, simpler, extras, fileId: fileId ?? null };
        const conversationId = activeId ?? (await createConversation(null)).id;
        if (!activeId) adopt(conversationId);
        setState((s) => ({ ...s, conversationId }));
        setActiveId(conversationId);
        await readAnswer(conversationId, ask, controller.signal, setState);
      } catch (error) {
        if (isConversationMissing(error)) setActiveId(null);
        if (!isAbortError(error)) setState((s) => ({ ...s, error: errorText(error) }));
      } finally {
        controllerRef.current = null;
        await queryClient.invalidateQueries({ queryKey: conversationKeys.all });
        setState((s) => ({ ...IDLE, conversationId: s.conversationId, error: s.error }));
      }
    },
    [activeId, adopt, choices, createConversation, queryClient, setActiveId],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  // Only the chat that asked shows the streaming answer; other chats show their saved history.
  const isActiveChat = state.conversationId === activeId;
  return { ...state, isActiveChat, send, stop };
}
