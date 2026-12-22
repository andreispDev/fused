// Every word the launch video adds on top of the app. Edit here; scenes take these as props.
export const COPY = {
  intro: { name: "Fused", tagline: "Private AI on your own computer." },
  dashboard: { headline: "Your work, at\u00a0a\u00a0glance.", detail: "Usage, models and memory, live." },
  documents: { headline: "Answers from your files.", detail: "With the page they came from." },
  grammar: { headline: "English, fixed as you type.", detail: "Every fix says why." },
  today: { headline: "Your day, in one list.", detail: "Tasks and reminders, by project." },
  assistant: {
    headline: "Answers that teach.",
    steps: ["Quick answer", "Step by step", "Real-life example"],
  },
  closing: {
    name: "Fused",
    tagline: "Private AI on your own computer.",
    cta: "Get Fused for Windows",
    detail: "Works offline with Ollama. No account needed.",
    note: "Demo data shown.",
  },
} as const;
