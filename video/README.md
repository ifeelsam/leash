# Leash launch video

4-minute launch/demo video, built with Remotion. No music (hackathon rule): narration + synthesized UI sound design only.

```bash
pnpm install --ignore-workspace
pnpm sfx            # synthesise UI sounds (ffmpeg, no assets)
pnpm vo             # placeholder narration (macOS `say`), free, for timing
pnpm vo eleven      # final narration via ElevenLabs CLI (spends quota; cached by text hash)
pnpm studio         # preview
pnpm render         # out/leash-launch.mp4  (1080p30)
```

- Narration lives in `src/script.ts`. Scene lengths are driven by the audio, so changing the voice re-times everything.
- On-screen data lives in `src/data.ts`.
  - `REAL`: verified onchain values (Tachi tx hashes, addresses, limits, 33 tests).
  - `DEMO`: scripted placeholders for features not built yet (agent loop / HCS topic, ENS records, dashboard). **Replace with real values before submission** and re-record those scenes against the real UI if possible.
- Captions are generated from the narration, so the video reads on mute.
