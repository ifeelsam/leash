import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { C, F, ramp } from "../theme";
import { Dot, In, Pill, Sfx, Type, Window } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

const STEPS = [
  "subname momentum.leash.eth created",
  "agent key generated",
  "vault deployed · Tachi Signet",
  "vault deployed · Hedera testnet",
  "HCS topic created",
  "records set · leash.policy · leash.hcs",
  "leash.status delegated to the agent key",
];

const AGENTS: [string, string, string, number][] = [
  ["dca.leash.eth", "Smart DCA", C.ok, 0.45],
  ["momentum.leash.eth", "Momentum", C.warn, 0.12],
  ["grid.leash.eth", "Grid", C.ok, 0.7],
];

export const Fleet: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const b = t.beats[0];
  const L = b.end - b.start;
  const stepAt = (i: number) => b.start + 24 + ((L - 20) * i) / STEPS.length;
  const newAt = stepAt(STEPS.length - 1) + 24;
  return (
    <SceneFrame t={t} tint="#27324a" glow={0.5}>
      <AbsoluteFill>
        <In at={4} x={-40} style={{ position: "absolute", left: 90, top: 200 }}>
          <Window title="~/leash" w={960}>
            <div style={{ padding: "26px 34px", fontFamily: F.mono, fontSize: 23, lineHeight: "44px", height: 520 }}>
              <div><span style={{ color: C.ok }}>$</span> <Type text="pnpm create-agent momentum" at={10} cps={34} caret={false} style={{ color: C.bone }} /></div>
              {STEPS.map((s, i) => (
                <In key={s} at={stepAt(i)} y={8} len={14}><div style={{ color: C.dim }}><span style={{ color: C.ok }}>✓</span> {s}</div></In>
              ))}
              <In at={newAt} y={8}><div style={{ color: C.bone, marginTop: 10 }}>done in one command.</div></In>
            </div>
          </Window>
        </In>
        <In at={b.start + 10} x={40} style={{ position: "absolute", left: 1120, top: 200, width: 710 }}>
          <div style={{ borderRadius: 24, padding: "30px 34px", background: C.panel, border: `1px solid ${C.line2}`, boxShadow: "0 40px 100px rgba(0,0,0,.6)", minHeight: 520 }}>
            <div style={{ fontFamily: F.mono, fontSize: 16, color: C.dim, letterSpacing: 2.2, marginBottom: 18 }}>FLEET · *.leash.eth</div>
            {AGENTS.map(([name, strat, col, spent], i) => {
              const isNew = i === 1;
              const p = isNew ? ramp(f, newAt, 26) : 1;
              return (
                <div key={name} style={{ height: 118 * p, overflow: "hidden", opacity: p }}>
                  <div style={{ height: 104, marginBottom: 14, borderRadius: 16, padding: "0 24px", display: "flex", alignItems: "center", gap: 18, background: `linear-gradient(90deg, ${col}12, rgba(255,255,255,.025) 50%)`, border: `1px solid ${isNew ? C.warn + "99" : C.line2}`, boxShadow: isNew ? `0 0 ${40 * p}px ${C.warn}33` : "none" }}>
                    <Dot color={col} size={14} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: F.mono, fontSize: 23 }}>{name}</div>
                      <div style={{ fontSize: 18, color: C.dim, marginTop: 6 }}>{strat}</div>
                    </div>
                    <div style={{ width: 150 }}>
                      <div style={{ height: 8, borderRadius: 9, background: "rgba(255,255,255,.07)" }}><div style={{ width: `${spent * 100}%`, height: "100%", borderRadius: 9, background: col }} /></div>
                      <div style={{ fontFamily: F.mono, fontSize: 14, color: C.dim, marginTop: 8, textAlign: "right" }}>{isNew ? "new" : "of daily cap"}</div>
                    </div>
                  </div>
                </div>
              );
            })}
            <In at={newAt + 30} y={10} style={{ marginTop: 14 }}><Pill color={C.bone} size={17} fill={false}>pause or remove any agent from its subname</Pill></In>
          </div>
        </In>
      </AbsoluteFill>
      {STEPS.map((_, i) => (<Sfx key={i} name="tick" at={stepAt(i)} vol={0.3} />))}
      <Sfx name="ok" at={newAt} vol={0.5} />
    </SceneFrame>
  );
};
