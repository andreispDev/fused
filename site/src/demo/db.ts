// Everything the demo "saves". It lives in this page's memory: a reload brings the samples back.
import type { ChangeSet, FileInfo, Message, Scan } from "@/shared/types/api";
import { SCAN } from "./data/code";
import {
  FILE_ANSWERS,
  HANDBOOK_FILES,
  VACATION_QUESTION,
} from "./data/handbook";
import { lessonAnswer } from "./data/lessons";
import { LETTERS, TEMPLATES } from "./data/documents";
import * as P from "./data/projects";
import { SETTINGS } from "./data/system";
import { at, newId } from "./data/time";

export function message(
  role: Message["role"],
  content: string,
  extra: Partial<Message> = {},
): Message {
  const created_at = new Date().toISOString();
  return {
    id: newId(),
    role,
    content,
    mode: "general",
    created_at,
    sources: [],
    ...extra,
  };
}

const QUESTION = "What is compound interest?";
const plainAsk = {
  conversation_id: "",
  language: null,
  length: null,
  simpler: false,
  extras: [],
};
const vacation = FILE_ANSWERS.find(({ matches }) =>
  matches.test(VACATION_QUESTION),
);
const inFiles = { mode: "document" as const, created_at: at(-1) };

export const db = {
  settings: SETTINGS,
  chats: P.CHATS,
  messages: {
    [P.CHAT.handbook]: [
      message("user", VACATION_QUESTION, inFiles),
      message("assistant", vacation?.answer ?? "", {
        ...inFiles,
        sources: vacation?.sources ?? [],
      }),
    ],
    [P.CHAT.interest]: [
      message("user", QUESTION),
      message(
        "assistant",
        lessonAnswer({ ...plainAsk, message: QUESTION }) ?? "",
      ),
    ],
  } as Record<string, Message[]>,
  files: { [P.CHAT.handbook]: HANDBOOK_FILES } as Record<string, FileInfo[]>,
  folders: P.FOLDERS,
  roles: P.ROLES,
  facts: P.FACTS,
  notes: P.NOTES,
  tasks: P.TASKS,
  letters: LETTERS,
  templates: TEMPLATES,
  aboutMe: ["I sell handmade bags online.", "I like short answers."],
  scan: SCAN as Scan,
  changeSets: [] as ChangeSet[],
};
