import { useActiveConversation } from "../../conversations";
import { choiceFor, NEW_CHAT, useChatChoices, type ChatChoice } from "../chatChoicesStore";

/** The open chat's level/theme choice, and a way to change it. */
export function useChatChoice() {
  const { activeId } = useActiveConversation();
  const { choices, choose } = useChatChoices();
  return {
    choice: choiceFor(choices, activeId),
    choose: (choice: ChatChoice) => choose(activeId ?? NEW_CHAT, choice),
  };
}
