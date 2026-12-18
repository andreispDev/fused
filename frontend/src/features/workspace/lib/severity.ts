import type { Severity } from "../../../shared/types/api";

/** Worst first: the order of the report. */
export const SEVERITIES: Severity[] = ["high", "medium", "low"];

export const SEVERITY_TEXT: Record<Severity, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};
