import { Markdown } from "../../../shared/components/Markdown";
import type { ConversationDetail } from "../../../shared/types/api";

/** The chat laid out for paper: title, document name, then each turn. */
export function PrintableConversation({ conversation }: { conversation: ConversationDetail }) {
  return (
    <main>
      <h1>{conversation.title}</h1>
      {conversation.active_file && (
        <p className="meta">Document: {conversation.active_file.original_name}</p>
      )}
      {conversation.messages.map((message) => (
        <section key={message.id} className={`turn ${message.role}`}>
          <h2>{message.role === "user" ? "You" : "Train of Thoughts"}</h2>
          {message.role === "user" ? <p>{message.content}</p> : <Markdown text={message.content} />}
        </section>
      ))}
    </main>
  );
}
