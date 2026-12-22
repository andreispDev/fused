// The sentences the demo can check. Each part is plain text, or a [mistake, fix, reason].
import type { GrammarCheck, GrammarIssue, Rewrites } from "@/shared/types/api";

type Fix = [wrong: string, right: string, reason: string];
type Sample = { parts: (string | Fix)[]; rewrites: Rewrites["rewrites"] };

const SAMPLES: Sample[] = [
  {
    parts: [
      "The new dashboard ",
      ["help", "helps", "One dashboard, so the verb needs an s."],
      " our team ",
      ["works", "work", "After “helps our team”, use the plain verb."],
      " faster ",
      ["every days", "every day", "“Every” goes with one day, so no s."],
      ".",
    ],
    rewrites: [
      {
        style: "fluent",
        text: "Our team gets more done every day with the new dashboard.",
      },
      {
        style: "standard",
        text: "The new dashboard helps our team work faster every day.",
      },
      {
        style: "professional",
        text: "The new dashboard improves our team's daily productivity.",
      },
    ],
  },
  {
    parts: [
      "She ",
      ["don't", "doesn't", "Use “doesn't” with she, he or it."],
      " ",
      ["likes", "like", "After “doesn't”, use the plain verb."],
      " coffee.",
    ],
    rewrites: [
      { style: "fluent", text: "She's not a coffee person." },
      { style: "standard", text: "She doesn't like coffee." },
      { style: "professional", text: "She prefers not to drink coffee." },
    ],
  },
];

const wrongText = (sample: Sample) =>
  sample.parts
    .map((part) => (typeof part === "string" ? part : part[0]))
    .join("");
const rightText = (sample: Sample) =>
  sample.parts
    .map((part) => (typeof part === "string" ? part : part[1]))
    .join("");

export const GRAMMAR_SAMPLE = wrongText(SAMPLES[0]!);
export const GRAMMAR_HELP = `The demo can only check its sample sentences, because no AI runs here. Try: “${wrongText(SAMPLES[1]!)}” The installed app checks anything you type.`;

/** The mistakes left in `text`, or null if it isn't this sample (with any of its fixes applied). */
function issuesIn(sample: Sample, text: string): GrammarIssue[] | null {
  const issues: GrammarIssue[] = [];
  let pos = 0;
  for (const part of sample.parts) {
    if (typeof part === "string") {
      if (!text.startsWith(part, pos)) return null;
      pos += part.length;
      continue;
    }
    const [wrong, right] = part;
    // The longer one first: "helps" also starts with "help".
    const found = [wrong, right]
      .sort((a, b) => b.length - a.length)
      .find((option) => text.startsWith(option, pos));
    if (found === undefined) return null;
    if (found === wrong)
      issues.push({
        original: wrong,
        suggestion: right,
        reason: "",
        start: pos,
        end: pos + wrong.length,
      });
    pos += found.length;
  }
  return pos === text.length ? issues : null;
}

/** The check of a sample sentence; "too short yet" while one is being typed; else null. */
export function checkSample(text: string): GrammarCheck | null {
  const typed = text.trim();
  for (const sample of SAMPLES) {
    const issues = issuesIn(sample, typed);
    if (issues)
      return {
        enabled: true,
        language: "en",
        corrected: rightText(sample),
        issues,
      };
  }
  const isBeginning = SAMPLES.some((sample) =>
    wrongText(sample).startsWith(typed),
  );
  if (isBeginning || typed.length < 8)
    return { enabled: true, language: "en", corrected: null, issues: [] };
  const isRewrite = SAMPLES.some((sample) =>
    sample.rewrites.some(({ text: t }) => t === typed),
  );
  return isRewrite
    ? { enabled: true, language: "en", corrected: typed, issues: [] }
    : null;
}

/** Why each fix was made, in the order asked. */
export function reasonsFor(
  changes: { original: string; suggestion: string }[],
): string[] {
  const fixes = SAMPLES.flatMap((sample) =>
    sample.parts.filter((part) => typeof part !== "string"),
  );
  return changes.map(
    ({ original, suggestion }) =>
      fixes.find((fix) => fix[0] === original && fix[1] === suggestion)?.[2] ??
      "This reads better.",
  );
}

export function rewritesFor(text: string): Rewrites {
  const typed = text.trim();
  const sample = SAMPLES.find(
    (s) => issuesIn(s, typed) || s.rewrites.some((r) => r.text === typed),
  );
  return { enabled: true, rewrites: sample?.rewrites ?? [] };
}
