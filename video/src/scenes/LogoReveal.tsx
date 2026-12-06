import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { C, F, OUT, ramp } from "../theme";
import { Mark, Wordmark } from "../ui/Logo";
import { Sfx } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

export const LogoReveal: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const [b0, b1] = t.beats;
  const draw = ramp(f, 8, 52, OUT);
  const word = ramp(f, 40, 30);
  const lift = ramp(f, b1.start - 6, 30) * 110;
  const tag = ramp(f, b1.start, 26);
  const pulse = (k: number) => ramp(f, 50 + k * 14, 60, OUT);
  return (
    <SceneFrame t={t} tint="#2a3550" glow={0.7} push={0.05}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        {/* pulse rings from the collar */}
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ position: "absolute", width: 300 + pulse(k) * 1300, height: 300 + pulse(k) * 1300, borderRadius: 9999, border: `1.5px solid rgba(242,238,229,${0.18 * (1 - pulse(k))})`, transform: `translateY(${-lift}px)` }} />
        ))}
        <div style={{ transform: `translateY(${-lift}px)`, display: "flex", alignItems: "center", gap: 34 }}>
          <Mark p={draw} size={250} />
          <div style={{ opacity: word, transform: `translateX(${(1 - word) * -30}px)`, filter: `blur(${(1 - word) * 8}px)` }}>
            <Wordmark size={210} />
          </div>
        </div>
        <div style={{ position: "absolute", top: 600, opacity: tag, transform: `translateY(${(1 - tag) * 16}px)`, textAlign: "center" }}>
          <div style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: 74, color: C.bone, letterSpacing: -1.5 }}>Onchain spending limits for AI agents.</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.dim, letterSpacing: 5, marginTop: 26, opacity: ramp(f, b1.start + 40, 24) }}>THE CHAIN HOLDS THE LEASH</div>
        </div>
      </AbsoluteFill>
      <Sfx name="swell" at={0} vol={0.45} />
      <Sfx name="snap" at={44} vol={0.6} />
      <Sfx name="whoosh" at={b1.start - 6} vol={0.35} />
    </SceneFrame>
  );
};
