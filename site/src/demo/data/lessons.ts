// Prepared answers for the general chat. No AI runs in the demo: these are written in advance.
import type { ChatAsk } from "../types";
import { INTEREST, type Lesson } from "./interest";

const LESSONS: Lesson[] = [
  INTEREST,
  {
    matches: /simple interest/i,
    answer: `## Quick Answer
Simple interest is counted only on the money you **started with**. Compound interest is counted on the money plus the interest so far.

## Side by Side
| After | Simple (5%) | Compound (5%) |
|---|---|---|
| 1 year | $105.00 | $105.00 |
| 2 years | $110.00 | $110.25 |
| 10 years | $150.00 | $162.89 |

## Key Takeaways
- They start out equal.
- The gap grows every year.`,
    followUps: ["Can you show 10 years?", "What is compound interest?"],
  },
  {
    matches: /10 years|ten years/i,
    answer: `## Quick Answer
$100 at 5% a year grows to about **$162.89** in 10 years, without adding anything.

| Year | You have |
|---|---|
| 1 | $105.00 |
| 3 | $115.76 |
| 5 | $127.63 |
| 7 | $140.71 |
| 10 | $162.89 |

## Key Takeaways
- The first year adds $5.00. The tenth adds $7.76.`,
    followUps: [
      "How is it different from simple interest?",
      "What is compound interest?",
    ],
  },
  {
    matches: /internet/i,
    answer: `## Quick Answer
The internet is a huge set of computers joined by cables and radio. They pass small pieces of data to each other until the data reaches you.

## Step-by-Step Explanation
1. You type an address, such as a website name.
2. Your device asks a **name server** which number belongs to that name.
3. Your request is cut into small **packets** and sent out.
4. **Routers** pass each packet along, one hop at a time.
5. The website's computer sends its page back the same way, and your browser puts the pieces together.

## Real-Life Scenario
Think of mailing a book one page at a time. Each page has your friend's address and a page number. The pages may take different roads, but your friend can still put the book in order.

## Key Takeaways
- Names are turned into numbers.
- Data travels in small numbered pieces.
- Many computers help pass it along.`,
    followUps: ["Explain photosynthesis simply", "What is compound interest?"],
  },
  {
    matches: /photosynthesis/i,
    answer: `## Quick Answer
Photosynthesis is how plants make their own food from **sunlight, water and air**.

## Step-by-Step Explanation
1. Roots take in water.
2. Leaves take in a gas called carbon dioxide.
3. The green part of the leaf, **chlorophyll**, catches sunlight.
4. The plant uses that light to turn water and gas into **sugar**.
5. It lets out **oxygen**, which we breathe.

## Real-Life Scenario
Think of a kitchen. Water and carbon dioxide are the ingredients, sunlight is the stove, and sugar is the meal. Oxygen is the steam that leaves through the window.

## Key Takeaways
- Light in, food out.
- Oxygen is what is left over.`,
    followUps: ["How does the internet work?", "What is compound interest?"],
  },
];

const lessonFor = (question: string) =>
  LESSONS.find((lesson) => lesson.matches.test(question));

function withTagalogScenario(answer: string, scenario: string): string {
  return answer.replace(/(## Real-Life Scenario\n)[^\n]+/, `$1${scenario}`);
}

/** The prepared answer for a question in the way it was asked, or null if there is none. */
export function lessonAnswer(ask: ChatAsk): string | null {
  const lesson = lessonFor(ask.message);
  if (!lesson) return null;
  if (ask.extras.length > 0) {
    const added = ask.extras
      .map((extra) => lesson.extras?.[extra])
      .filter(Boolean);
    return added.length > 0 ? added.join("\n\n") : null;
  }
  if (ask.simpler) return lesson.simpler ?? null;
  if (ask.language === "filipino" || ask.language === "taglish")
    return lesson.tagalog ?? null;
  const answer =
    ask.length === "short" ? (lesson.short ?? lesson.answer) : lesson.answer;
  if (ask.language !== "scenario_filipino") return answer;
  return lesson.tagalogScenario
    ? withTagalogScenario(answer, lesson.tagalogScenario)
    : null;
}

export const lessonFollowUps = (question: string) =>
  lessonFor(question)?.followUps ?? [];
