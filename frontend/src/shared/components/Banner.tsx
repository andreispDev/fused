import { Alert } from "@chakra-ui/react";
import type { ReactNode } from "react";

type Tone = "info" | "warning" | "error";
type Props = { tone: Tone; children: ReactNode; className?: string };

/** A message strip (Ollama status, chat errors): a Saas UI alert, in grays. */
export function Banner({ tone, children, className }: Props) {
  return (
    <Alert.Root
      status={tone}
      role={tone === "error" ? "alert" : "status"}
      rounded="none"
      className={`animate-enter [&_code]:font-mono ${className ?? ""}`}
    >
      <Alert.Indicator />
      <Alert.Content fontSize="sm">{children}</Alert.Content>
    </Alert.Root>
  );
}
