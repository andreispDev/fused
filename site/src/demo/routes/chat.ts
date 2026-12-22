// Chats, their files, and the answers (sent word by word, like the real model does).
import type { Conversation, Source } from "@/shared/types/api";
import { FILE_ANSWERS, FILE_FOLLOW_UPS } from "../data/handbook";
import { lessonAnswer, lessonFollowUps } from "../data/lessons";
import { newId } from "../data/time";
import { db, message } from "../db";
import { DemoError, route, wait } from "../router";
import type { ChatAsk } from "../types";

const WORD_MS = 22;
const THINKING_MS = 500;
const TITLE_LENGTH = 40;

const GENERAL_HELP = `**This is a demo, so its answers are written in advance.** It has none for that question, or for that way of asking it.

Try one of these:
- What is compound interest?
- How does the internet work?
- Explain photosynthesis simply

The installed app answers anything you ask, with a model that runs on your computer.`;
const FILE_HELP = `**This is a demo, so its answers are written in advance.** It has none for that question.

Try one of these:
- How many sick days do I get?
- Who approves my leave?
- Is there free parking? (The files don't say, so Fused tells you that.)`;

type Answer = { text: string; sources: Source[] };

function answerFor(ask: ChatAsk): Answer {
  const hasFiles = (db.files[ask.conversation_id] ?? []).length > 0;
  if (!hasFiles)
    return { text: lessonAnswer(ask) ?? GENERAL_HELP, sources: [] };
  const found = FILE_ANSWERS.find(({ matches }) => matches.test(ask.message));
  return { text: found?.answer ?? FILE_HELP, sources: found?.sources ?? [] };
}

const find = (id: string): Conversation => {
  const chat = db.chats.find((c) => c.id === id);
  if (!chat) throw new DemoError("That chat was deleted.", 404);
  return chat;
};
const change = (id: string, changes: Partial<Conversation>) => {
  const changed = { ...find(id), ...changes };
  db.chats = db.chats.map((c) => (c.id === id ? changed : c));
  return changed;
};

function streamAnswer(ask: ChatAsk, signal?: AbortSignal): Response {
  const chat = find(ask.conversation_id);
  const { text, sources } = answerFor(ask);
  const mode = (db.files[chat.id] ?? []).length > 0 ? "document" : "general";
  const history = (db.messages[chat.id] ??= []);
  history.push(message("user", ask.message, { mode }));
  const title =
    chat.title === "New chat" ? ask.message.slice(0, TITLE_LENGTH) : chat.title;
  change(chat.id, { title, updated_at: new Date().toISOString() });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      let sent = "";
      await wait(THINKING_MS);
      for (const word of text.match(/\s*\S+/g) ?? []) {
        if (signal?.aborted) break;
        send("token", { text: word });
        sent += word;
        await wait(WORD_MS);
      }
      const saved = message("assistant", sent, { mode, sources });
      if (sent) history.push(saved);
      if (signal?.aborted)
        return controller.error(new DOMException("Stopped", "AbortError"));
      if (sources.length > 0) send("sources", { sources });
      send("done", { message_id: saved.id, title });
      controller.close();
    },
  });
  return new Response(body, {
    headers: { "Content-Type": "text/event-stream" },
  });
}

function followUps(id: string): string[] {
  if ((db.files[id] ?? []).length > 0) return FILE_FOLLOW_UPS;
  const lastQuestion = (db.messages[id] ?? []).findLast(
    (m) => m.role === "user",
  );
  return lessonFollowUps(lastQuestion?.content ?? "");
}

function search(query: string, chatId: string | null) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = db.chats
    .filter((chat) => !chatId || chat.id === chatId)
    .flatMap((chat) => (db.messages[chat.id] ?? []).map((m) => ({ chat, m })))
    .filter(({ m }) =>
      words.every((word) => m.content.toLowerCase().includes(word)),
    )
    .map(({ chat, m }) => ({
      conversation_id: chat.id,
      conversation_title: chat.title,
      message_id: m.id,
      role: m.role,
      snippet: m.content.replace(/[#*|]/g, "").slice(0, 160),
      created_at: m.created_at,
    }));
  return { hits, has_more: false };
}

const UPLOADS_OFF =
  "Adding files is turned off in the demo. Open “Employee handbook” to try one.";

export const CHAT_ROUTES = [
  route("GET", "/conversations", () => db.chats),
  route("POST", "/conversations", ({ body }) => {
    const { folder_id } = body as { folder_id: string | null };
    const now = new Date().toISOString();
    const role_id =
      db.folders.find((f) => f.id === folder_id)?.default_role_id ?? null;
    const chat = {
      id: newId(),
      title: "New chat",
      pinned: false,
      folder_id,
      role_id,
      created_at: now,
      updated_at: now,
    };
    db.chats = [chat, ...db.chats];
    return chat;
  }),
  route("DELETE", "/conversations", () => {
    db.chats = [];
  }),
  route("GET", "/conversations/:id", ({ params: [id = ""] }) => ({
    ...find(id),
    messages: [...(db.messages[id] ?? [])],
    files: db.files[id] ?? [],
  })),
  route("PATCH", "/conversations/:id", ({ params: [id = ""], body }) =>
    change(id, body as Partial<Conversation>),
  ),
  route("DELETE", "/conversations/:id", ({ params: [id = ""] }) => {
    db.chats = db.chats.filter((c) => c.id !== id);
  }),
  route("DELETE", "/conversations/:id/files", ({ params: [id = ""] }) => {
    db.files[id] = [];
  }),
  route(
    "DELETE",
    "/conversations/:id/files/:id",
    ({ params: [id = "", fileId] }) => {
      db.files[id] = (db.files[id] ?? []).filter((f) => f.id !== fileId);
    },
  ),
  route("GET", "/files/:id", ({ params: [id] }) =>
    Object.values(db.files)
      .flat()
      .find((f) => f.id === id),
  ),
  route("POST", "/files/upload", () => {
    throw new DemoError(UPLOADS_OFF);
  }),
  route("POST", "/chat", ({ body, signal }) =>
    streamAnswer(body as ChatAsk, signal),
  ),
  route("POST", "/chat/follow-ups", ({ body }) => ({
    questions: followUps((body as { conversation_id: string }).conversation_id),
  })),
  route("GET", "/search", ({ query }) =>
    search(query.get("q") ?? "", query.get("conversation_id")),
  ),
];
