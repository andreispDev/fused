import { useEffect, useState } from "react";
import { toPlainText } from "../lib/plainText";

const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

/** Read text aloud with the computer's own voices (offline). One text at a time. */
export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  useEffect(
    () => () => {
      if (canSpeak && isSpeaking) speechSynthesis.cancel();
    },
    [isSpeaking],
  );

  const speak = (markdown: string) => {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(toPlainText(markdown));
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    speechSynthesis.speak(utterance);
  };
  const stop = () => {
    speechSynthesis.cancel();
    setIsSpeaking(false);
  };
  return {
    canSpeak,
    isSpeaking,
    toggle: (markdown: string) => (isSpeaking ? stop() : speak(markdown)),
  };
}
