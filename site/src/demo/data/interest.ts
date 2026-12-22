// The fullest prepared lesson: it has every length, language and extra the app offers.
import type { ChatAsk } from "../types";

export type Lesson = {
  matches: RegExp;
  answer: string;
  short?: string;
  simpler?: string;
  /** The real-life example in Tagalog, and the whole answer in Tagalog. */
  tagalogScenario?: string;
  tagalog?: string;
  extras?: Partial<Record<ChatAsk["extras"][number], string>>;
  followUps: string[];
};

const INTEREST_STEPS = `## Step-by-Step Explanation
1. You save **$100** at 5% a year.
2. After one year you have **$105**.
3. Next year, the 5% is counted on **$105**, not on $100. You get $5.25.
4. Each year the growth gets a little bigger.`;

export const INTEREST: Lesson = {
  matches: /compound interest/i,
  answer: `## Quick Answer
Compound interest means you earn interest on your money **and** on the interest it already earned.

## Outline
1. What you start with
2. What happens each year
3. Why it speeds up

${INTEREST_STEPS}

## Real-Life Scenario
Think of a snowball rolling down a hill. The snowball is your savings and the fresh snow is the interest. A bigger ball picks up more snow with every turn.

## Key Takeaways
- Interest earns interest.
- Starting early matters most.
- The same rule works against you on a loan.

## Quick Quiz
You have $200 at 10% a year. How much do you have after **two** years?`,
  short: `## Quick Answer
You earn interest on your money **and** on the interest it already earned.

## Step-by-Step Explanation
1. $100 at 5% becomes **$105**.
2. Next year the 5% is counted on $105.

## Real-Life Scenario
A snowball rolling downhill: the bigger it gets, the more snow it picks up.

## Key Takeaways
- Interest earns interest.`,
  simpler: `## Quick Answer
Your money makes a little money. Then that little money makes money too.

## Step-by-Step Explanation
1. You put 10 coins in a jar.
2. The jar gives you 1 extra coin. Now you have 11.
3. Next time it counts all 11 coins, so you get a bit more than 1.

## Key Takeaways
- Leave the coins in the jar, and the jar grows faster.`,
  tagalogScenario: `Isipin mo ang bola ng putik na pinagugulong pababa ng burol. Ang bola ay ang ipon mo, at ang dumidikit na putik ay ang interes. Habang lumalaki ang bola, mas marami ang dumidikit sa bawat ikot.`,
  tagalog: `## Maikling Sagot
Sa compound interest, tumutubo ang pera mo **at** pati ang tubong kinita na nito.

## Paliwanag na Hakbang-hakbang
1. Nag-ipon ka ng **₱100** sa 5% bawat taon.
2. Pagkatapos ng isang taon, may **₱105** ka na.
3. Sa susunod na taon, sa **₱105** na kukuwentahin ang 5%, hindi na sa ₱100.

## Halimbawa sa Totoong Buhay
Parang bola ng putik na gumugulong pababa ng burol: habang lumalaki, mas marami ang dumidikit.

## Mga Dapat Tandaan
- Ang tubo ay tumutubo rin.
- Mas mabuti kung maaga kang magsimula.`,
  extras: {
    scenario: `## Real-Life Scenario
You plant one mango tree. Its seeds grow into more trees, and those trees drop seeds too. The first tree is your savings; every new tree is interest that now earns for you.`,
    table: `## In a Table
| Year | Start | Interest (5%) | End |
|---|---|---|---|
| 1 | $100.00 | $5.00 | $105.00 |
| 2 | $105.00 | $5.25 | $110.25 |
| 3 | $110.25 | $5.51 | $115.76 |`,
    steps: INTEREST_STEPS,
    examples: `## More Examples
- **Savings:** $1,000 at 5% becomes about $1,629 in 10 years.
- **Credit card:** unpaid interest is added to what you owe, so next month's interest is larger.`,
    quiz: `## Quick Quiz
1. What is interest counted on in the second year?
2. Who gains more: someone who saves for 10 years, or for 20?`,
  },
  followUps: [
    "How is it different from simple interest?",
    "Can you show 10 years?",
  ],
};
