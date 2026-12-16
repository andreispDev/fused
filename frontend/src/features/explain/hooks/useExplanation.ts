import { useQuery } from "@tanstack/react-query";
import { explainTerm } from "../api";

/** The explanation of a term, asked once and kept for the session. */
export function useExplanation(term: string | null, context: string) {
  return useQuery({
    queryKey: ["explain", term, context],
    queryFn: ({ signal }) => explainTerm(term ?? "", context, signal),
    enabled: term !== null,
    staleTime: Infinity,
    retry: false,
  });
}
