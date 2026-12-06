import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { REAL } from "../data";
import { C, F, ramp } from "../theme";
import { Lockup } from "../ui/Logo";
import { Pill, Sfx } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

export const Close: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const b = t.beats[0];
  const p = ramp(f, 4, 50);
  const tag = ramp(f, b.start, 30);
  const pills = ramp(f, b.end - 6, 26);
  const out = 1 - ramp(f, t.dur - 28, 28);
  return (
    <SceneFrame t={t} tint="#2a3550" glow={0.65} push={0.04} fadeOut={1}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: out }}>
        <div style={{ marginTop: -190 }}><Lockup p={p} size={170} /></div>
        <div style={{ position: "absolute", top: 590, textAlign: "center", opacity: tag, transform: `translateY(${(1 - tag) * 18}px)` }}>
          <div style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: 92, color: C.bone, letterSpacing: -2 }}>Let your agent run. Not away.</div>
        </div>
        <div style={{ position: "absolute", top: 760, display: "flex", gap: 16, opacity: pills, transform: `translateY(${(1 - pills) * 14}px)` }}>
          <Pill color={C.bone} size={24} fill={false}>Tachi Signet</Pill>
          <Pill color={C.bone} size={24} fill={false}>Hedera testnet</Pill>
          <Pill color={C.bone} size={24} fill={false}>ENS · Sepolia</Pill>
        </div>
        <div style={{ position: "absolute", top: 850, fontFamily: F.mono, fontSize: 21, color: C.dim, letterSpacing: 4, opacity: pills }}>
          {REAL.tests} TESTS · 3 OUTCOMES · {REAL.reasons.length} REJECTION REASONS · 2 CHAINS · BUILT FOR ETHGLOBAL AGENTIC MARKETS
        </div>
      </AbsoluteFill>
      <Sfx name="swell" at={0} vol={0.4} />
      <Sfx name="snap" at={26} vol={0.55} />
    </SceneFrame>
  );
};
