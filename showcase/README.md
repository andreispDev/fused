# Showcase video

A ~100-second film of Train of Thoughts, made with [Remotion](https://www.remotion.dev).
Every shot is the real app, recorded from a local demo copy with made-up data, never your own chats.

## Rebuild it

1. Start a demo backend on port 8124 with an empty `DATA_DIR` (it serves the built frontend):
   `python -m app.desktop --port 8124 --ui-dir ../frontend/dist` from `backend/`.
2. `bash recording/reseed.sh`: cooking theme, a Biology folder, three demo chats.
3. `cd recording && node session.mjs`: drives headless Edge through every feature and saves
   frames to `recording/clips/` (about 25 minutes; `CLIPS=lesson,grammar` records only some).
4. `node recording/build_clips.mjs`: encodes each clip to `public/clips/*.mp4` and writes
   its timings to `src/clips/*.json`.
5. `npx remotion studio` to preview, `npx remotion render Showcase out/showcase.mp4` to export.

The answers come from the local model, so a new recording reads a little differently: check each
scene's segment times in `src/scenes/features.ts` (the comments say what happens when).

## Layout

- `src/Showcase.tsx`: scene order and transitions.
- `src/scenes/`: the opening lesson, the feature scenes (data only) and the end card.
- `src/components/ClipShot.tsx`: plays a recorded clip with a camera and the recorded cursor.
- `SPEC.md`, `STORYLINES.md`: the plan the film follows.

No music or voice: add them in an editor if you want them. Remotion is free for individuals and
small teams; see its license for companies.
