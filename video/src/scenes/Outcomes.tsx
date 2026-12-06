import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { REAL } from "../data";
import { C, F, ramp } from "../theme";
import { In, Pill, Sfx } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

const cards = [
  { k: "ok", c: C.ok, title: "Executed", body: "Within every limit. The swap runs immediately.", ev: "ActionExecuted", frac: 0.34 },
  { k: "warn", c: C.warn, title: "Queued", body: "Over the approval threshold. Funds reserved. Waits for the owner.", ev: "ActionQueued", frac: 0.5 },
  { k: "bad", c: C.bad, title: "Rejected", body: "Breaks a rule. No funds move. The attempt is logged onchain.", ev: "ActionRejected", frac: 0.68 },
] as const;

const Glyph: React.FC<{ k: string; c: string; p: number }> = ({ k, c, p }) => (
  <svg width="110" height="110" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 22px ${c}88)` }}>
    {k === "ok" && <path d="M4.5 12.5 L9.5 17.5 L19.5 6.5" strokeDasharray="30" strokeDashoffset={30 * (1 - p)} />}
    {k === "warn" && <><circle cx="12" cy="12" r="9" strokeDasharray="57" strokeDashoffset={57 * (1 - p)} /><path d="M12 7 V12 L15.5 14" strokeDasharray="12" strokeDashoffset={12 * (1 - p)} /></>}
    {k === "bad" && <><path d="M6 6 L18 18" strokeDasharray="17" strokeDashoffset={17 * (1 - p)} /><path d="M18 6 L6 18" strokeDasharray="17" strokeDashoffset={17 * (1 - p)} /></>}
  </svg>
);

export const Outcomes: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const b = t.beats[0];
  const L = b.end - b.start;
  const reasonStart = b.end + 6;
  return (
    <SceneFrame t={t} tint="#25304a" glow={0.5}>
      <AbsoluteFill style={{ alignItems: "center" }}>
        <div style={{ position: "absolute", top: 150, display: "flex", gap: 36 }}>
          {cards.map((c) => {
            const at = b.start + L * c.frac;
            const p = ramp(f, at, 30);
            const g = ramp(f, at + 6, 24);
            const rej = c.k === "bad";
            const shake = rej ? Math.sin(f * 2.2) * 5 * (1 - ramp(f, at, 14)) * (f > at ? 1 : 0) : 0;
            return (
              <div key={c.k} style={{ width: 540, height: 500, borderRadius: 28, padding: 40, position: "relative", opacity: 0.12 + 0.88 * p, transform: `translateY(${(1 - p) * 60}px) translateX(${shake}px) scale(${0.96 + 0.04 * p})`, background: `linear-gradient(180deg, ${c.c}16, ${C.panel} 62%)`, border: `1.5px solid ${c.c}${Math.round(50 + p * 70).toString(16)}`, boxShadow: `0 40px 100px rgba(0,0,0,.6), 0 0 ${110 * p}px ${c.c}30` }}>
                <Glyph k={c.k} c={c.c} p={g} />
                <div style={{ fontSize: 72, fontWeight: 600, letterSpacing: -3, marginTop: 28, color: C.bone }}>{c.title}</div>
                <div style={{ fontSize: 27, lineHeight: 1.4, color: C.dim, marginTop: 14, maxWidth: 440 }}>{c.body}</div>
                <div style={{ position: "absolute", left: 40, bottom: 34 }}><Pill color={c.c} size={19}>{c.ev}</Pill></div>
              </div>
            );
          })}
        </div>
        {/* eight reasons */}
        <div style={{ position: "absolute", top: 740, textAlign: "center", width: 1700 }}>
          <In at={reasonStart}><div style={{ fontFamily: F.mono, fontSize: 18, color: C.dim, letterSpacing: 3, marginBottom: 22 }}>EIGHT WAYS TO BE REJECTED. EACH ONE LOGGED WITH ITS REASON.</div></In>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center" }}>
            {REAL.reasons.map((r, i) => {
              const hit = ramp(f, reasonStart + 8 + i * 7, 14);
              return (
                <div key={r} style={{ opacity: hit, transform: `translateY(${(1 - hit) * 14}px)` }}>
                  <Pill color={C.bad} size={22}>{r}</Pill>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
      {cards.map((c) => (<Sfx key={c.k} name={c.k === "ok" ? "ok" : c.k === "warn" ? "queue" : "thud"} at={b.start + L * c.frac} vol={c.k === "bad" ? 0.55 : 0.5} />))}
      {REAL.reasons.map((_, i) => (<Sfx key={i} name="tick" at={reasonStart + 8 + i * 7} vol={0.22} />))}
    </SceneFrame>
  );
};
