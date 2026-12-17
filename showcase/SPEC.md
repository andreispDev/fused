# SPEC — Train of Thoughts showcase

1920×1080, 30 fps, ~90 s. Rendered with Remotion. Real app recordings (headless Edge at 2×, real
Ollama answers) in `public/clips/`; their click and typing times in `src/clips/*.json`.

## Numbers (from the HyperFrames motion rules and Emil Kowalski's animation skills)

| Thing | Value |
| --- | --- |
| Ground | warm paper `#f4f4f2`, a faint radial light; dark scenes on `#0f0f10` |
| App window | 1560 px wide (0.5417 of a 2880 px recording), corners 22 px, soft two-layer shadow |
| Camera moves | 0.5 s, `bezier(0.65, 0, 0.35, 1)` both ways; punch-ins 1.45–1.9×, text stays ≥ 26 px |
| Arrivals | `bezier(0.16, 1, 0.3, 1)` (long tail), 0.45–0.7 s; exits 40% shorter, `bezier(0.7, 0, 0.84, 0)` |
| Titles | per word: blur 6 px → 0, opacity 0 → 1 in 0.13 s, 0.067 s apart; 64–88 px, Inter 600; a landed title never moves |
| Labels | 30 px Inter 500 on a white pill, blur-in 0.2 s; hold 0.5 s + 0.3 s a word |
| Cursor | macOS arrow, 54 px (5% of height), follows the real recorded path; press = 0.92 scale for 80 ms |
| Speed | the model's writing plays at 3–6×; clicks and results play at 1× |
| Transitions | 4 kinds: zoom through the Send button, blur swap, carry across (window shrinks into the next), colour flood to dark for the lock |
| Banned | bounce on UI, click rings, floating/pulsing loops, the same fade-up on every title, a logo in a corner |

## Shots

| # | Time | Shot |
| --- | --- | --- |
| 1 | 0–4 s | Hook: close on the Quick Answer landing; "Stuck on photosynthesis?" |
| 2 | 4–9 s | Reveal: pull back to the whole app; the name and "a patient tutor that runs on your computer" |
| 3 | 9–24 s | Ask + lesson: typing, Send, the lesson writes itself; labels name each section; the quiz opens |
| 4 | 24–33 s | Stuck: *Make it clearer* → Table + Scenario → explained again |
| 5 | 33–39 s | Highlight "chlorophyll" → *Explain* window |
| 6 | 39–55 s | Notes: attach the PDF, answer with sources; "World Cup?" → "This information is not in the document." |
| 7 | 55–62 s | Whiteboard photo read by the local vision model |
| 8 | 62–71 s | Grammar pane: fixes, Apply all, Better ways to say it |
| 9 | 71–76 s | Ctrl+K search, move to the Biology folder |
| 10 | 76–81 s | Settings tabs, dark theme, Dashboard |
| 11 | 81–86 s | PIN lock and unlock; "Private by default" |
| 12 | 86–92 s | End card: the logo, the name, `ollama pull qwen3:4b-instruct` |
