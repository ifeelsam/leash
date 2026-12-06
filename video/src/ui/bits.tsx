import { Audio } from "@remotion/media";
import { Sequence, staticFile, useCurrentFrame } from "remotion";
import { C, F, OUT, ramp } from "../theme";

export const Sfx: React.FC<{ name: string; at: number; vol?: number }> = ({ name, at, vol = 0.7 }) => (
  <Sequence from={Math.max(0, Math.round(at))} layout="none">
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={vol} />
  </Sequence>
);

/** entrance wrapper: fade + rise */
export const In: React.FC<{ at: number; len?: number; y?: number; x?: number; scale?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  at, len = 22, y = 24, x = 0, scale = 1, children, style,
}) => {
  const f = useCurrentFrame();
  const p = ramp(f, at, len);
  return (
    <div style={{ opacity: p, transform: `translate(${(1 - p) * x}px, ${(1 - p) * y}px) scale(${scale + (1 - scale) * p})`, ...style }}>{children}</div>
  );
};

export const Pill: React.FC<{ color?: string; children: React.ReactNode; size?: number; fill?: boolean }> = ({
  color = C.dim, children, size = 22, fill = true,
}) => (
  <span
    style={{
      display: "inline-flex", alignItems: "center", gap: 10, padding: `${size * 0.32}px ${size * 0.7}px`, borderRadius: 999,
      border: `1.5px solid ${color}55`, background: fill ? `${color}18` : "transparent", color, fontFamily: F.mono, fontSize: size,
      fontWeight: 500, letterSpacing: 0.2, whiteSpace: "nowrap",
    }}
  >
    {children}
  </span>
);

export const Dot: React.FC<{ color: string; size?: number }> = ({ color, size = 12 }) => (
  <span style={{ width: size, height: size, borderRadius: 99, background: color, boxShadow: `0 0 ${size * 1.6}px ${color}`, display: "inline-block" }} />
);

/** types `text` from frame `at` at `cps` chars/sec; optional blinking caret */
export const Type: React.FC<{ text: string; at: number; cps?: number; caret?: boolean; style?: React.CSSProperties }> = ({
  text, at, cps = 38, caret = true, style,
}) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor(((f - at) / 30) * cps)));
  const done = n >= text.length;
  const blink = Math.floor(f / 15) % 2 === 0;
  return (
    <span style={style}>
      {text.slice(0, n)}
      {caret && (!done || blink) && f >= at && <span style={{ color: C.bone, opacity: 0.9 }}>▍</span>}
    </span>
  );
};

/** macOS-style window chrome */
export const Window: React.FC<{ title?: string; w: number; h?: number; children: React.ReactNode; style?: React.CSSProperties; glow?: string }> = ({
  title, w, h, children, style, glow,
}) => (
  <div
    style={{
      width: w, height: h, borderRadius: 18, background: C.panel, border: `1px solid ${C.line2}`, overflow: "hidden",
      boxShadow: `0 40px 120px rgba(0,0,0,.65), 0 0 0 1px rgba(0,0,0,.6)${glow ? `, 0 0 120px ${glow}` : ""}`, ...style,
    }}
  >
    <div style={{ height: 46, display: "flex", alignItems: "center", gap: 9, padding: "0 18px", borderBottom: `1px solid ${C.line}`, background: C.panel2 }}>
      {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
        <span key={c} style={{ width: 12, height: 12, borderRadius: 9, background: c, opacity: 0.85 }} />
      ))}
      <span style={{ marginLeft: 16, fontFamily: F.mono, fontSize: 15, color: C.dim }}>{title}</span>
    </div>
    {children}
  </div>
);

export const Cursor: React.FC<{ x: number; y: number; press?: number }> = ({ x, y, press = 0 }) => (
  <svg width="34" height="34" viewBox="0 0 24 24" style={{ position: "absolute", left: x, top: y, transform: `scale(${1 - press * 0.12})`, filter: "drop-shadow(0 4px 8px rgba(0,0,0,.6))" }}>
    <path d="M5 3 L5 19 L9.3 15.2 L12 21 L14.4 20 L11.8 14.3 L17.5 14 Z" fill="#fff" stroke="#000" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

export const Chip: React.FC<{ children: React.ReactNode; accent?: string }> = ({ children, accent = C.bone }) => (
  <span style={{ fontFamily: F.mono, fontSize: 19, color: accent, padding: "9px 16px", borderRadius: 10, background: "rgba(255,255,255,.05)", border: `1px solid ${C.line2}` }}>{children}</span>
);
