import { loadFont as loadGeist } from "@remotion/google-fonts/Geist";
import { loadFont as loadMono } from "@remotion/google-fonts/GeistMono";
import { loadFont as loadSerif } from "@remotion/google-fonts/InstrumentSerif";
import { Easing, interpolate } from "remotion";

const sans = loadGeist("normal", { weights: ["300", "400", "500", "600", "700"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["400", "500", "600"], subsets: ["latin"] });
const serif = loadSerif("normal", { weights: ["400"], subsets: ["latin"] });
const serifI = loadSerif("italic", { weights: ["400"], subsets: ["latin"] });
export const ready = Promise.all([sans, mono, serif, serifI].map((f) => f.waitUntilDone()));

export const C = {
  ink: "#07080A",
  ink2: "#0C0E11",
  panel: "#12151A",
  panel2: "#171B21",
  line: "rgba(255,255,255,0.08)",
  line2: "rgba(255,255,255,0.14)",
  bone: "#F2EEE5",
  dim: "#8C919B",
  dim2: "#5B606A",
  ok: "#3DDC97",
  warn: "#FFB224",
  bad: "#FF5252",
  cord: "#F2EEE5",
};

export const F = {
  sans: sans.fontFamily,
  mono: mono.fontFamily,
  serif: serif.fontFamily,
};

export const OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const INOUT = Easing.bezier(0.65, 0, 0.35, 1);

/** 0→1 over `len` frames starting at `at` (expo-out by default) */
export const ramp = (frame: number, at: number, len = 20, easing = OUT) =>
  interpolate(frame, [at, at + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

/** fade scene in/out */
export const edge = (frame: number, dur: number, fin = 10, fout = 14) =>
  Math.min(ramp(frame, 0, fin, Easing.linear), 1 - ramp(frame, dur - fout, fout, Easing.linear));
