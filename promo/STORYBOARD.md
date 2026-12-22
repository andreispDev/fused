# Train of Thoughts — premium product film (Remotion)

- Length: about 2 min 45 s, 1920×1080, 30 fps.
- Screens: the app's **real React components** (`frontend/src`), running on a fictional,
  offline sample data set (`src/app/fixtures.ts`). Nothing is redrawn by hand.
- One app instance plays through the whole film. A director (`src/film/director.ts`) sets what it
  shows at every frame (open view, open dialog, typed text, answer so far), so the film moves
  continuously from feature to feature instead of cutting between screenshots.
- Highlight explainers: a soft spotlight dims the rest of the window, a ring draws around the
  feature, and an explanation card (plain icon, title, one line, real-name chips) slides in
  beside it. At most two on screen; each stays at least 2.5 s.
- Transitions: camera flights inside the app (push in on a button, the next view opens, pull out),
  chapter cards that sweep across with the feature's name, and light/dark 3D hero orbits.
- Honesty: every name and number is fictional; the Claude switch is shown off; the code scan is
  of a code folder; no "certified", "compliant" or "unhackable".

| # | Chapter | Time | What the app shows | Highlight explainers |
|---|---|---|---|---|
| 1 | Cold open | 0–7 | Dark. "Some files can never go online." The window rises in 3D, the Wi-Fi icon goes off. | — |
| 2 | Reveal | 7–14 | Light and dark windows orbit; the name lands. | Works offline · Ollama, No account |
| 3 | Organized answers | 14–32 | A question is asked; the answer streams in as Quick Answer → Outline → Steps → Real-Life Example → Key Takeaways; follow-ups appear. | Teaching answers · Simple words, Real example · Answer tools · Read aloud, Copy, Word |
| 4 | Your style | 32–40 | Settings → Learning: level, theme, answer format. | Answers your way |
| 5 | Document mode | 40–60 | Five files in one chat (one still reading), quick actions, an answer with file and page sources, then the refusal line. | Many files at once · Answers only from your files |
| 6 | Grammar | 60–70 | A sentence in the composer; the Grammar pane lists fixes and better wordings. | Live English check · Fluent, Standard, Professional |
| 7 | Projects | 70–84 | Project window: Instructions, Memory facts, Role. | The project remembers · Tutor, Reader, Writer, Reviewer |
| 8 | Planner | 84–98 | Notes and Tasks, the Today view, a reminder pops in. | Tasks and reminders |
| 9 | Documents | 98–114 | Letters editor and a Word template being filled. | Your templates · Word, PDF |
| 10 | Code folder | 114–130 | Linked folder; a proposed change with Approve and write; the Problems scan. | Checks your code offline · Bandit, Semgrep, gitleaks, OSV |
| 11 | Search and Dashboard | 130–140 | Search across chats; usage, models, memory and disk. | Find anything · See what runs |
| 12 | Private and locked | 140–154 | Settings → Model with "Allow Claude models" off; the PIN lock screen. | Private by default · PIN lock |
| 13 | Close | 154–165 | Both windows float: "Private. Offline. Ready for any task." End card with "All names and data in this film are fictional." | — |
