import { useQuery } from "@tanstack/react-query";
import type { GrammarCheck } from "../../../shared/types/api";
import { useGrammarSettings } from "../../settings";
import { explainFixes } from "../api";

/** The check's fixes with their "why" filled in once it arrives (Settings: explain on). */
export function useGrammarReasons(result: GrammarCheck) {
  const explain = useGrammarSettings()?.explain === true;
  const corrected = result.corrected ?? "";
  const changes = result.issues.map((issue) => [issue.original, issue.suggestion]);
  const query = useQuery({
    queryKey: ["grammar-reasons", corrected, changes],
    queryFn: () => explainFixes(corrected, result.issues),
    enabled: explain && result.issues.length > 0,
    staleTime: Infinity, // the same fixes always get the same reasons
    retry: false,
  });
  const reasons = query.data?.reasons ?? [];
  return {
    issues: result.issues.map((issue, i) => ({ ...issue, reason: reasons[i] ?? issue.reason })),
    /** The reasons are still being written (the fixes are already shown). */
    isExplaining: explain && query.isPending && result.issues.length > 0,
  };
}
