import { Markdown } from "../../../shared/components/Markdown";
import type { ConversationDetail } from "../../../shared/types/api";
import { documentNames } from "../lib/exportConversation";

/** The chat laid out for paper: title, document names, then each turn. */
export function PrintableConversation({ conversation }: { conversation: ConversationDetail }) {
  return (
    <main>
      <h1>{conversation.title}</h1>
      {conversation.files.length > 0 && <p className="meta">{documentNames(conversation)}</p>}
      {conversation.messages.map((message) => (
        <section key={message.id} className={`turn ${message.role}`}>
          <h2>{message.role === "user" ? "You" : "Train of Thoughts"}</h2>
          {message.role === "user" ? <p>{message.content}</p> : <Markdown text={message.content} />}
        </section>
      ))}
    </main>
  );
}
