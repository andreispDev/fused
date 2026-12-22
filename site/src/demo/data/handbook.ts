// The sample files and the prepared answers of the "Employee handbook" chat.
import type { FileInfo, Source } from "@/shared/types/api";
import { at } from "./time";

const file = (
  id: string,
  name: string,
  pages: number,
  chunks: number,
  mime: string,
): FileInfo => ({
  id,
  original_name: name,
  mime,
  size_bytes: pages * 41_000,
  page_count: pages,
  chunk_count: chunks,
  status: "ready",
  error_msg: null,
  created_at: at(-2),
});

const HANDBOOK = file(
  "f-handbook",
  "employee-handbook.pdf",
  48,
  96,
  "application/pdf",
);
const BENEFITS = file(
  "f-benefits",
  "benefits-summary.docx",
  6,
  12,
  "application/msword",
);
export const HANDBOOK_FILES = [HANDBOOK, BENEFITS];

const from = (
  source: FileInfo,
  page: number,
  snippet: string,
  score = 0.86,
): Source => ({
  page,
  chunk_index: page,
  score,
  snippet,
  file_id: source.id,
  file_name: source.original_name,
  line: null,
});

/** The app's own fixed reply when a file doesn't hold the answer. */
export const NOT_IN_DOCUMENT = "This information is not in the document.";

type FileAnswer = { matches: RegExp; answer: string; sources: Source[] };

export const VACATION_QUESTION = "How many vacation days do new hires get?";
export const FILE_ANSWERS: FileAnswer[] = [
  {
    matches: /^summarize/i,
    answer: `## Summary
The handbook covers working hours, leave, conduct and pay for all full-time staff. The benefits file adds health cover and what happens to unused leave.

- **Hours:** 9:00 to 18:00, with two remote days a week.
- **Leave:** 15 vacation days and 10 sick days a year.
- **Health cover:** starts on the first day of the second month.`,
    sources: [
      from(
        HANDBOOK,
        8,
        "Working hours are 9:00 to 18:00. Staff may work remotely two days a week.",
      ),
      from(
        BENEFITS,
        1,
        "Health cover starts on the first day of the second month.",
      ),
    ],
  },
  {
    matches: /key points/i,
    answer: `- 15 vacation days a year, usable after 90 days
- Two remote days a week
- Health cover starts in the second month
- Expense claims are due within 30 days`,
    sources: [
      from(
        HANDBOOK,
        12,
        "Full-time employees receive 15 vacation days per calendar year.",
      ),
      from(HANDBOOK, 31, "Expense claims must be filed within 30 days."),
    ],
  },
  {
    matches: /tables?/i,
    answer: `One table, from **benefits-summary.docx**:

| Leave | Days a year | Moves to next year |
|---|---|---|
| Vacation | 15 | Up to 5 |
| Sick | 10 | No |
| Parental | 60 | No |`,
    sources: [from(BENEFITS, 3, "Vacation 15, Sick 10, Parental 60.")],
  },
  {
    matches: /paid out/i,
    answer:
      "No. Unused days are **not paid out**. Up to **5 days** move to the next year, and the rest expire on 31 December.",
    sources: [
      from(
        BENEFITS,
        3,
        "Up to five unused days carry over. Unused leave is not paid out.",
      ),
    ],
  },
  {
    matches: /approves?|manager/i,
    answer:
      "Your **direct manager** approves leave. Ask at least **two weeks** before the first day off.",
    sources: [
      from(
        HANDBOOK,
        13,
        "Leave is approved by the direct manager, two weeks in advance.",
      ),
    ],
  },
  {
    matches: /sick/i,
    answer:
      "You get **10 sick days** a year. A doctor's note is needed after **three days** in a row.",
    sources: [
      from(
        HANDBOOK,
        14,
        "Ten sick days per year. A medical note is required after three days.",
      ),
    ],
  },
  {
    matches: /remote|home/i,
    answer:
      "You can work from home **two days a week**, agreed with your manager.",
    sources: [from(HANDBOOK, 8, "Staff may work remotely two days a week.")],
  },
  {
    matches: /vacation|leave|days off/i,
    answer: `New hires get **15 vacation days** a year.

- They can be used after the first **90 days**.
- Ask your manager **two weeks** ahead.
- Up to **5 unused days** move to the next year.`,
    sources: [
      from(
        HANDBOOK,
        12,
        "Full-time employees receive 15 vacation days per calendar year.",
      ),
      from(BENEFITS, 3, "Up to five unused days carry over."),
    ],
  },
  {
    matches: /parking|gym|dog|pet|stock/i,
    answer: NOT_IN_DOCUMENT,
    sources: [],
  },
];

export const FILE_FOLLOW_UPS = [
  "Can unused days be paid out?",
  "Is there free parking?",
];
