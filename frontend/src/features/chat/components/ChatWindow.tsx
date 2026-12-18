import { Paperclip, Sparkles } from "lucide-react";
import { Banner } from "../../../shared/components/Banner";
import { CodeText } from "../../../shared/components/CodeText";
import { useActiveConversation, useConversationDetail } from "../../conversations";
import { useRef, type ReactNode } from "react";
import {
  AttachButton,
  ChatFileList,
  FileDropzone,
  MAX_FOLDER_FILES,
  QuickActions,
  useFileUpload,
  type DroppedFiles,
} from "../../files";
import { useAnswerSettings } from "../hooks/useAnswerSettings";
import { useChatStream } from "../hooks/useChatStream";
import { useStopOnEscape } from "../hooks/useStopOnEscape";
import { notYetSaved } from "../pendingQuestion";
import { ChatChoicePicker } from "./ChatChoicePicker";
import { ChatInput } from "./ChatInput";
import { MessageList } from "./MessageList";
import { Chip } from "../../../shared/components/Chip";

const STARTERS = [
  "How does the internet work?",
  "Explain photosynthesis simply",
  "What is compound interest?",
];

/** First screen of a new chat, with a few questions to start from. */
function EmptyChat({ onPick }: { onPick: (question: string) => void }) {
  return (
    <div className="flex flex-1 animate-enter flex-col items-center justify-center gap-4 p-6 text-center">
      <Sparkles className="float size-10 text-fg" strokeWidth={1.5} aria-hidden="true" />
      <h2 className="text-2xl font-semibold tracking-tight text-balance">
        What do you want to learn today?
      </h2>
      <p className="max-w-md text-body text-pretty text-fg-muted">
        Ask anything. You'll get a quick answer, a step-by-step explanation and a real-life example.
      </p>
      <ul className="mt-2 flex flex-wrap justify-center gap-2">
        {STARTERS.map((question) => (
          <li key={question}>
            <Chip className="lift" onClick={() => onPick(question)}>
              {question}
            </Chip>
          </li>
        ))}
      </ul>
      <p className="mt-6 flex max-w-md items-center justify-center gap-2 text-xs text-fg-subtle">
        <Paperclip className="size-3.5 shrink-0" aria-hidden="true" />
        Import files or a whole folder to chat with them (PDF, Word, PowerPoint, Excel, pictures,
        code or text).
      </p>
    </div>
  );
}

type Props = {
  /** Extra buttons under each answer, from other features (e.g. "Check grammar"). */
  answerExtra?: (answer: string) => ReactNode;
};

/** Window 1: AI chat. */
export function ChatWindow({ answerExtra }: Props) {
  const { activeId } = useActiveConversation();
  const { data } = useConversationDetail(activeId);
  const chat = useChatStream();
  const view = useAnswerSettings();
  const upload = useFileUpload();
  useStopOnEscape(chat.isStreaming, chat.stop);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messages = data?.messages ?? [];
  const pendingQuestion = notYetSaved(messages, chat.isActiveChat ? chat.pendingQuestion : null);
  const isEmpty = messages.length === 0 && !pendingQuestion;
  const addFiles = ({ files, isCut }: DroppedFiles) => {
    upload.upload(files);
    if (isCut)
      upload.addProblem(`Only the first ${MAX_FOLDER_FILES} files of the folder were added.`);
  };

  return (
    <FileDropzone onFiles={addFiles}>
      {isEmpty ? (
        <EmptyChat onPick={chat.send} />
      ) : (
        <MessageList
          conversationId={activeId}
          messages={messages}
          pendingQuestion={pendingQuestion}
          // Streaming off: the dots stay until the whole answer is saved and shown.
          answerSoFar={view.isLive ? chat.answerSoFar : ""}
          sources={chat.sources}
          progress={chat.progress}
          isStreaming={chat.isStreaming && chat.isActiveChat}
          answerOptions={{
            canSimplify: view.canSimplify && !chat.isStreaming,
            canListen: view.canListen,
            canClarify: !chat.isStreaming,
            onSimpler: (question) => void chat.send(question, { simpler: true }),
            onAskAgain: (question, again) => void chat.send(question, again),
            extra: answerExtra,
          }}
          showSources={view.showSources}
          showFollowUps={view.showFollowUps}
          onAsk={(question) => void chat.send(question)}
        />
      )}
      {chat.error && chat.isActiveChat && (
        <Banner tone="error" className="mx-auto w-full max-w-3xl rounded-xl">
          <CodeText text={chat.error} />
        </Banner>
      )}
      {upload.problems.length > 0 && (
        <Banner
          tone="error"
          className="mx-auto w-full max-w-3xl rounded-xl"
          onDismiss={upload.clearProblems}
        >
          <ul className="flex flex-col gap-0.5">
            {upload.problems.map((problem, index) => (
              <li key={index}>{problem}</li>
            ))}
          </ul>
        </Banner>
      )}
      <ChatInput
        isStreaming={chat.isStreaming}
        onSend={chat.send}
        onStop={chat.stop}
        inputRef={inputRef}
        above={
          <>
            <ChatFileList
              uploadingNames={upload.uploadingNames}
              onFileJob={(message, fileId) => void chat.send(message, { fileId })}
              disabled={chat.isStreaming}
            />
            <QuickActions
              onSend={chat.send}
              onAsk={() => inputRef.current?.focus()}
              disabled={chat.isStreaming}
            />
          </>
        }
        tools={
          <>
            <AttachButton onFiles={addFiles} />
            <ChatChoicePicker />
          </>
        }
      />
    </FileDropzone>
  );
}
