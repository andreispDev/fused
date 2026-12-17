import { FileDown, Sheet } from "lucide-react";
import { ActionButton } from "../../../shared/components/ActionButton";
import { useExport } from "../hooks/useExport";
import { markdownToHtml } from "../lib/markdownToHtml";

const HAS_TABLE = /^\s*\|.*\|\s*$/m;

/** "Word" and, when the answer has a table, "Excel" under an answer (in every mode). */
export function ExportAnswerButtons({ answer }: { answer: string }) {
  const exporter = useExport();
  const title = answer
    .split("\n")
    .find((line) => line.trim())
    ?.replace(/[#*_`>]/g, "")
    .trim();
  const name = (title ?? "Answer").slice(0, 60);
  return (
    <>
      <ActionButton
        icon={FileDown}
        label="Word"
        onClick={() => exporter.word(name, markdownToHtml(answer))}
      />
      {HAS_TABLE.test(answer) && (
        <ActionButton
          icon={Sheet}
          label="Excel"
          onClick={() => exporter.excel(name, markdownToHtml(answer))}
        />
      )}
    </>
  );
}
