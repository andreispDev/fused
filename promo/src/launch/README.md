# Fused launch video (60 s, 1920×1080, 30 fps)

The screens are the app's real components from `frontend/src`, running on made-up data. Nothing
is a screenshot, so a UI change in the app shows up in the next render.

| Time | Scene (`scenes/`) | What happens |
|---|---|---|
| 0–4 s | `IntroScene` | Two tracks draw and fuse into the mark; name; tagline. The top node opens into the next scene |
| 4–10 s | `DashboardScene` | Browser swings in, dashboard cards deal in, numbers count up |
| 10–20.5 s | `FeaturesScene` | Cursor opens three pages: a file chat with sources, the Grammar Checker, Today |
| 20.5–31 s | `WorkScene` | One sentence fills a Word template; then a project's notes |
| 31–40.5 s | `CodeScene` | A code folder's scan finds a problem; the proposed fix is read and approved. The window flips to dark |
| 40.5–48 s | `AssistantScene` | A question is typed and sent; the answer streams in |
| 48–54.5 s | `PrivacyScene` | The app locks, a PIN opens it, and the window shrinks into the logo tile |
| 54.5–60 s | `ClosingScene` | Mark, name, tagline, call to action |

## Change it

- **Words:** `copy.ts`. **Sample data:** `data.ts`, `workData.ts`. **Colors and font:** `brand.ts`.
- **Camera and timing:** the `MOVES` list and frame numbers at the top of each scene.
- **Sounds:** `node tools/make-sfx.mjs` makes them all; volumes are the `<Sfx>` lines in each scene.
- Every scene is also its own composition (Studio → Launch-scenes) and can be rendered alone.

## Render (from `promo/`)

    npm install
    node tools/make-sfx.mjs      # once: makes the sound files (not in git)
    npx remotion studio
    npx remotion render Launch out/fused-launch-60s.mp4 --crf=16

Check a new render for one-frame glitches (needs numpy and Pillow, both in `backend/.venv`):

    npx remotion ffmpeg -i out/fused-launch-60s.mp4 -q:v 3 out/v/f%04d.jpg
    ../backend/.venv/Scripts/python tools/flicker.py out/v

Fast text, cursor and camera moves score too; look at any other frame it lists.

Three rules that keep renders correct: only one scene with the app may be mounted at a time (the
app's stores are global), and the app has no scroll boxes here (Chrome can mispaint them in 3D),
and `useProduct.ts` repaints the window before every capture.

A scene that needs clicks or typing in the app passes `act` to `BrowserWindow`: it brings the app
to this frame's state one step at a time, so any frame can be drawn on its own.
