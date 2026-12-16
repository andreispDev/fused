import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AnswerFormat, ExplanationLevel, ScenarioTheme } from "../../shared/types/api";

/** This chat's level, theme and format; a missing value means "use the one from Settings". */
export type ChatChoice = { level?: ExplanationLevel; theme?: ScenarioTheme; format?: AnswerFormat };

/** The key for a new chat that is not saved yet. */
export const NEW_CHAT = "new";

type ChatChoicesState = {
  choices: Record<string, ChatChoice>;
  choose: (chatId: string, choice: ChatChoice) => void;
  /** A new chat got its id: keep the choice made before the first message. */
  adopt: (chatId: string) => void;
};

/** Per-chat level/theme overrides, kept in this browser (localStorage). */
export const useChatChoices = create<ChatChoicesState>()(
  persist(
    (set) => ({
      choices: {},
      choose: (chatId, choice) =>
        set((state) => ({ choices: { ...state.choices, [chatId]: choice } })),
      adopt: (chatId) =>
        set((state) => {
          const { [NEW_CHAT]: draft, ...rest } = state.choices;
          return draft ? { choices: { ...rest, [chatId]: draft } } : state;
        }),
    }),
    { name: "tot-chat-choices" },
  ),
);

/** The choice for a chat (null id = the new chat). */
export function choiceFor(choices: Record<string, ChatChoice>, chatId: string | null): ChatChoice {
  return choices[chatId ?? NEW_CHAT] ?? {};
}
