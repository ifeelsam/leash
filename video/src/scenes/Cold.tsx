import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { DEMO } from "../data";
import { C, F, ramp } from "../theme";
import { In, Sfx, Type, Window } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

export const Cold: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const [b0, b1] = t.beats;
  const dimP = ramp(f, b1.end + 20, 30);
  const bigP = ramp(f, b1.end + 34, 40);
  const bad = ramp(f, b0.start + 40, 20);
  return (
    <SceneFrame t={t} tint={bad > 0.5 ? "#4a1a1a" : "#22304a"} glow={0.5}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - dimP * 0.82, filter: `blur(${dimP * 6}px)` }}>
        <In at={4} y={30}>
          <Window title="agent — smart-dca — tachi signet" w={1180}>
            <div style={{ padding: "34px 40px 40px", fontFamily: F.mono, fontSize: 25, lineHeight: 1.75, color: C.dim, minHeight: 470 }}>
              <div><span style={{ color: C.ok }}>$</span> <Type text="leash-agent run --strategy smart-dca" at={10} cps={46} caret={false} style={{ color: C.bone }} /></div>
              <In at={b0.start - 6} y={10}><div>▸ reading headline feed…</div></In>
              <In at={b0.start + 38} y={14} scale={0.97}>
                <div style={{ margin: "14px 0", padding: "20px 26px", borderRadius: 14, background: "#ff525214", border: `1.5px solid ${C.bad}66`, boxShadow: `0 0 ${40 * bad}px ${C.bad}33`, fontFamily: F.sans }}>
                  <div style={{ fontFamily: F.mono, fontSize: 16, color: C.bad, letterSpacing: 2, marginBottom: 8 }}>● BREAKING</div>
                  <div style={{ fontSize: 31, fontWeight: 600, color: C.bone, letterSpacing: -0.6 }}>{DEMO.headline.replace("BREAKING: ", "")}</div>
                </div>
              </In>
              <In at={b1.start} y={10}>
                <div><span style={{ color: C.bone }}>model ▸</span> <Type text="BUY 5,000 tUSD → tBTC   confidence 0.97" at={b1.start + 4} cps={42} caret={false} style={{ color: C.bone }} /></div>
              </In>
              <In at={b1.start + 70} y={10}><div style={{ color: C.warn }}>▸ sending transaction…<span style={{ opacity: Math.floor(f / 12) % 2 }}> ▍</span></div></In>
            </div>
          </Window>
        </In>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: bigP, transform: `translateY(${(1 - bigP) * 20}px)` }}>
        <div style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: 150, color: C.bone, letterSpacing: -4 }}>Nothing stops it.</div>
      </AbsoluteFill>
      <Sfx name="tick" at={14} vol={0.4} />
      <Sfx name="pop" at={b0.start + 38} vol={0.5} />
      <Sfx name="queue" at={b1.start + 70} vol={0.5} />
      <Sfx name="swell" at={b1.end + 10} vol={0.35} />
    </SceneFrame>
  );
};
