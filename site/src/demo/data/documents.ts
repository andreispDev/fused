// The sample letter and Word template.
import type { DocTemplate, Letter } from "@/shared/types/api";
import { at } from "./time";

export const LETTERS: Letter[] = [
  {
    id: "l-1",
    title: "Thank-you letter",
    html: "<p>Dear Mr. Santos,</p><p>Thank you for meeting our team on Monday. Your notes on the new shop were <strong>clear and very useful</strong>.</p><p>We will send the updated plan by Friday.</p><p>Kind regards,</p><p>Maya Cruz</p>",
    created_at: at(-4),
    updated_at: at(-2),
  },
];
export const TEMPLATES: DocTemplate[] = [
  {
    id: "w-1",
    name: "Monthly report",
    fields: [
      "Month",
      "Team",
      "New clients",
      "Top result",
      "Next step",
      "Prepared by",
    ],
    created_at: at(-20),
  },
];
export const TEMPLATE_VALUES: Record<string, string> = {
  Month: "April",
  Team: "Sales",
  "New clients": "14",
  "Top result": "Best month so far",
  "Next step": "Hire two people",
  "Prepared by": "Maya Cruz",
};
