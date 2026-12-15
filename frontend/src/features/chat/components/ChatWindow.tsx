import { Banner } from "../../../shared/components/Banner";
import { useActiveConversation, useConversationDetail } from "../../conversations";
import { ActiveFileChip, AttachButton, FileDropzone, useFileUpload } from "../../files";
import { useChatStream } from "../hooks/useChatStream";
import { ChatInput } from "./ChatInput";
import { MessageList } from "./MessageList";

function EmptyChat() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h2 className="text-2xl font-semibold tracking-tight">What do you want to learn today?</h2>
      <p className="max-w-md text-[15px] leading-relaxed text-fg-muted">
        Ask anything. You'll get a quick answer, a step-by-step explanation and a real-life example.
      </p>
    </div>
  );
}

/** Window 1: AI chat. */
export function ChatWindow() {
  const { activeId } = useActiveConversation();
  const { data } = useConversationDetail(activeId);
  const chat = useChatStream();
  const upload = useFileUpload();
  const messages = data?.messages ?? [];
  const pendingQuestion = chat.isActiveChat ? chat.pendingQuestion : null;
  const isEmpty = messages.length === 0 && !pendingQuestion;

  return (
    <FileDropzone onFile={upload.upload}>
      {isEmpty ? (
        <EmptyChat />
      ) : (
        <MessageList
          messages={messages}
          pendingQuestion={pendingQuestion}
          answerSoFar={chat.answerSoFar}
          sources={chat.sources}
          isStreaming={chat.isStreaming && chat.isActiveChat}
        />
      )}
      {chat.error && chat.isActiveChat && (
        <Banner tone="error" className="mx-auto w-full max-w-3xl rounded-xl">
          {chat.error}
        </Banner>
      )}
      {upload.error && (
        <Banner tone="error" className="mx-auto w-full max-w-3xl rounded-xl">
          {upload.error}
        </Banner>
      )}
      <ChatInput
        isStreaming={chat.isStreaming}
        onSend={chat.send}
        onStop={chat.stop}
        above={<ActiveFileChip uploadingName={upload.uploadingName} />}
        tools={<AttachButton onFile={upload.upload} disabled={upload.uploadingName !== null} />}
      />
    </FileDropzone>
  );
}
