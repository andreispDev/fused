import { ListChecks, ScrollText, Table2, type LucideIcon } from "lucide-react";

/** Whole-file jobs. The backend's intent check (services/intent_classifier.py) spots them in
 * these messages; `target` names what to work on: "this document", "all the documents", a name. */
export const FILE_JOBS: { label: string; icon: LucideIcon; message: (target: string) => string }[] =
  [
    { label: "Summarize", icon: ScrollText, message: (target) => `Summarize ${target}` },
    {
      label: "Key points",
      icon: ListChecks,
      message: (target) => `List the key points of ${target}`,
    },
    {
      label: "Extract tables",
      icon: Table2,
      message: (target) => `Extract the tables from ${target}`,
    },
  ];
