import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { DEMO, decisionHash, decisionJson } from "../data";
import { C, F, ramp } from "../theme";
import { In, Pill, Sfx, Type, Window } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

const STAGES = [
  ["ENS", "resolve name → vaults"],
  ["Price", "live feed"],
  ["Signals", "computed in code"],
  ["Model", "structured JSON"],
  ["Hash", "keccak256 of the JSON"],
  ["HCS", "logged before the tx"],
  ["propose()", "the vault decides"],
];

const scramble = (target: string, p: number, f: number) =>
  target.split("").map((ch, i) => (i < 2 || i / target.length < p ? ch : "0123456789abcdef"[Math.floor(Math.abs(Math.sin(f * 12.9898 + i * 78.233) * 43758.5453)) % 16])).join("");

export const Agent: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const [b0, b1] = t.beats;
  const l0 = b0.end - b0.start, l1 = b1.end - b1.start;
  const stageAt = (i: number) => (i < 4 ? b0.start + (l0 * i) / 4 : b1.start + (l1 * (i - 4)) / 3);
  const hashP = ramp(f, b1.start + 6, 36);
  const pretty = JSON.stringify(JSON.parse(decisionJson), null, 2);
  return (
    <SceneFrame t={t} tint="#26334d" glow={0.5}>
      <AbsoluteFill>
        {/* pipeline */}
        <div style={{ position: "absolute", left: 90, right: 90, top: 100, display: "flex", gap: 14 }}>
          {STAGES.map(([name, sub], i) => {
            const on = ramp(f, stageAt(i), 14);
            const last = i === STAGES.length - 1;
            return (
              <div key={name} style={{ flex: 1, position: "relative" }}>
                <div style={{ height: 124, borderRadius: 18, padding: "20px 20px", background: `linear-gradient(180deg, rgba(242,238,229,${0.02 + on * 0.07}), ${C.panel})`, border: `1.5px solid rgba(242,238,229,${0.1 + on * 0.5})`, boxShadow: on > 0.5 ? `0 0 50px rgba(242,238,229,${0.12 * on})` : "none" }}>
                  <div style={{ fontFamily: F.mono, fontSize: 14, color: on > 0.5 ? C.ok : C.dim2, letterSpacing: 1.6 }}>{String(i + 1).padStart(2, "0")}{on > 0.9 ? " ✓" : ""}</div>
                  <div style={{ fontSize: last ? 27 : 31, fontWeight: 600, letterSpacing: -0.8, marginTop: 8, color: on > 0.4 ? C.bone : C.dim }}>{name}</div>
                  <div style={{ fontSize: 15.5, color: C.dim, marginTop: 6, lineHeight: 1.3 }}>{sub}</div>
                </div>
              </div>
            );
          })}
        </div>
        {/* decision JSON */}
        <In at={b0.start + l0 * 0.55} y={30} style={{ position: "absolute", left: 90, top: 290 }}>
          <Window title="decision.json  ·  the model's output, validated with zod" w={820}>
            <pre style={{ margin: 0, padding: "24px 30px", fontFamily: F.mono, fontSize: 19, lineHeight: 1.47, color: C.dim, height: 480, overflow: "hidden", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              <Type text={pretty} at={b0.start + l0 * 0.6} cps={150} caret={false} style={{ color: C.bone }} />
            </pre>
          </Window>
        </In>
        {/* hash + HCS + propose */}
        <div style={{ position: "absolute", left: 960, top: 290, width: 870, display: "flex", flexDirection: "column", gap: 22 }}>
          <In at={b1.start}>
            <div style={{ padding: "26px 30px", borderRadius: 18, background: C.panel, border: `1px solid ${C.line2}` }}>
              <div style={{ fontFamily: F.mono, fontSize: 16, color: C.dim, letterSpacing: 2 }}>decisionHash = keccak256(canonical JSON)</div>
              <div style={{ fontFamily: F.mono, fontSize: 28, marginTop: 12, color: hashP >= 1 ? C.ok : C.bone, wordBreak: "break-all", lineHeight: 1.35 }}>{scramble(decisionHash, hashP, f)}</div>
            </div>
          </In>
          <In at={b1.start + l1 * 0.42}>
            <div style={{ padding: "26px 30px", borderRadius: 18, background: C.panel, border: `1px solid ${C.line2}`, display: "flex", alignItems: "center", gap: 22 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: F.mono, fontSize: 16, color: C.dim, letterSpacing: 2 }}>HEDERA CONSENSUS SERVICE</div>
                <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.6, marginTop: 10 }}>message submitted · topic <span style={{ fontFamily: F.mono }}>{DEMO.hcsTopic}</span></div>
              </div>
              <Pill color={C.ok} size={19}>consensus ✓</Pill>
            </div>
          </In>
          <In at={b1.start + l1 * 0.72}>
            <div style={{ padding: "26px 30px", borderRadius: 18, background: C.panel, border: `1px solid ${C.line2}` }}>
              <div style={{ fontFamily: F.mono, fontSize: 16, color: C.dim, letterSpacing: 2 }}>THEN, AND ONLY THEN</div>
              <div style={{ fontFamily: F.mono, fontSize: 27, marginTop: 12 }}>vault.propose(<span style={{ color: C.warn }}>Action</span>{"{ … decisionHash }"})</div>
            </div>
          </In>
        </div>
      </AbsoluteFill>
      {STAGES.map((_, i) => (<Sfx key={i} name="tick" at={stageAt(i)} vol={0.3} />))}
      <Sfx name="pop" at={b1.start + l1 * 0.42} vol={0.4} />
      <Sfx name="ok" at={b1.start + 6 + 36} vol={0.3} />
      <Sfx name="whoosh" at={b1.start + l1 * 0.72} vol={0.3} />
    </SceneFrame>
  );
};
