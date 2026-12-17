import { useMutation } from "@tanstack/react-query";
import { downloadBlob } from "../../../shared/lib/download";
import type { MadeFile } from "../../../shared/lib/http";
import { exportExcel, exportWord } from "../api";
import { htmlToBlocks, tablesOf } from "../lib/htmlToBlocks";

/** Save HTML (a letter, an answer) as Word, or its tables as Excel. */
export function useExport() {
  const save = (file: MadeFile) => downloadBlob(file.filename, file.blob);
  const word = useMutation({
    mutationFn: ({ title, html }: { title: string; html: string }) =>
      exportWord(title, htmlToBlocks(html)),
    onSuccess: save,
  });
  const excel = useMutation({
    mutationFn: ({ title, html }: { title: string; html: string }) =>
      exportExcel(title, tablesOf(html)),
    onSuccess: save,
  });
  return {
    word: (title: string, html: string) => word.mutate({ title, html }),
    excel: (title: string, html: string) => excel.mutate({ title, html }),
    isSaving: word.isPending || excel.isPending,
    error: word.error?.message ?? excel.error?.message ?? null,
  };
}
