import { SCENES } from "./script";
import vo from "./vo.json";

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
const LEAD = 0.6; // s before first line in a scene
const GAP = 0.45; // s between lines

export type Beat = { start: number; end: number; text: string; file: string };
export type SceneT = { id: string; start: number; dur: number; beats: Beat[] };

type VoFile = { lines: Record<string, { hash: string; dur: number }[]> };
const durs = (vo as unknown as VoFile).lines;

let cursor = 0;
export const TIMELINE: SceneT[] = SCENES.map((s) => {
  let t = LEAD * FPS;
  const beats: Beat[] = s.lines.map((text, i) => {
    const d = Math.ceil((durs[s.id]?.[i]?.dur ?? 3) * FPS);
    const b = { start: Math.round(t), end: Math.round(t) + d, text, file: `vo/${s.id}-${i}.mp3` };
    t += d + GAP * FPS;
    return b;
  });
  const dur = Math.ceil(Math.max(s.min * FPS, t - GAP * FPS + s.tail * FPS));
  const scene = { id: s.id, start: cursor, dur, beats };
  cursor += dur;
  return scene;
});

export const TOTAL = cursor;
export const scene = (id: string) => TIMELINE.find((s) => s.id === id)!;
