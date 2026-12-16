import { Square, Volume2, Wand2 } from "lucide-react";
import type { ReactNode } from "react";
import { useSpeech } from "../../../shared/hooks/useSpeech";
import { ActionButton } from "./ActionButton";
import { CopyButton } from "./CopyButton";

/** Which actions the settings turn on, and what "Explain simpler" asks again. */
export type AnswerOptions = {
  canSimplify: boolean;
  canListen: boolean;
  onSimpler: (question: string) => void;
  /** Extra buttons from other features (e.g. "Check grammar"). */
  extra?: (answer: string) => ReactNode;
};

type Props = { answer: string; question: string | null; options: AnswerOptions };

/** The buttons under a finished answer. */
export function AnswerActions({ answer, question, options }: Props) {
  const speech = useSpeech();
  return (
    <div className="-ml-2 flex animate-fade flex-wrap items-center">
      <CopyButton text={answer} />
      {options.canSimplify && question && (
        <ActionButton
          icon={Wand2}
          label="Explain simpler"
          onClick={() => options.onSimpler(question)}
        />
      )}
      {options.canListen && speech.canSpeak && (
        <ActionButton
          icon={speech.isSpeaking ? Square : Volume2}
          label={speech.isSpeaking ? "Stop reading" : "Listen"}
          pressed={speech.isSpeaking}
          onClick={() => speech.toggle(answer)}
        />
      )}
      {options.extra?.(answer)}
    </div>
  );
}
