import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { DEMO, REAL, decisionHash, short } from "../data";
import { C, F, ramp } from "../theme";
import { In, Pill, Sfx } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

const Net: React.FC<{ name: string; sub: string; accent: string; rows: [string, string][]; links: [string, string][]; glow?: number[] }> = ({ name, sub, accent, rows, links, glow = [] }) => (
  <div style={{ width: 830, borderRadius: 26, padding: "34px 40px", background: `linear-gradient(170deg, ${C.panel2}, ${C.panel})`, border: `1px solid ${C.line2}`, boxShadow: `0 40px 100px rgba(0,0,0,.6), 0 0 100px ${accent}14` }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div>
        <div style={{ fontSize: 52, fontWeight: 600, letterSpacing: -2 }}>{name}</div>
        <div style={{ fontFamily: F.mono, fontSize: 18, color: C.dim, marginTop: 6 }}>{sub}</div>
      </div>
      <Pill color={C.ok} size={18}>deployed</Pill>
    </div>
    <div style={{ height: 1, background: C.line2, margin: "26px 0 14px" }} />
    {rows.map(([k, v]) => (
      <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "11px 0", fontSize: 22 }}>
        <span style={{ color: C.dim }}>{k}</span><span style={{ fontFamily: F.mono }}>{v}</span>
      </div>
    ))}
    <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
      {links.map(([l, c], i) => (<div key={l} style={{ borderRadius: 999, boxShadow: `0 0 ${40 * (glow[i] ?? 0)}px ${c}`, transform: `scale(${1 + 0.08 * (glow[i] ?? 0)})` }}><Pill color={c} size={18}>{l} ↗</Pill></div>))}
    </div>
  </div>
);

export const Chains: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const b = t.beats[0];
  const b1 = t.beats[1];
  const pulse = (at: number) => ramp(f, at, 8) * (1 - ramp(f, at + 36, 14));
  const L = b.end - b.start;
  const vAt = b.start + L * 0.62;
  const vp = ramp(f, vAt, 30);
  return (
    <SceneFrame t={t} tint="#26324a" glow={0.5}>
      <AbsoluteFill>
        <div style={{ position: "absolute", left: 100, top: 110, display: "flex", gap: 60 }}>
          <In at={b.start - 4} x={-40} y={20}>
            <Net name="Hedera" sub={`testnet · chain ${REAL.hedera.chainId}`} accent={C.bone} rows={[["factory", short(REAL.hedera.factory)], ["strategy", "Smart DCA"], ["audit trail", `HCS ${DEMO.hcsTopic}`]]} links={[["HashScan · executed", C.ok], ["Mirror node · decisions", C.bone]]} />
          </In>
          <In at={b.start + L * 0.3} x={40} y={20}>
            <Net name="Tachi" sub={`Bitcoin signet · chain ${REAL.tachi.chainId}`} accent={C.warn} rows={[["factory", short(REAL.tachi.factory)], ["vault", short(REAL.tachi.vault)], ["policy size", "3.9 KB · fits the gas cap"]]} links={[["Explorer · allowed", C.ok], ["Explorer · rejected", C.bad]]} glow={[pulse(b1.start + 20), pulse(b1.start + 62)]} />
          </In>
        </div>
        {/* verification */}
        <div style={{ position: "absolute", left: 100, right: 100, top: 640, opacity: vp, transform: `translateY(${(1 - vp) * 30}px)` }}>
          <div style={{ borderRadius: 22, padding: "28px 38px", background: C.panel, border: `1px solid ${vp > 0.9 ? C.ok + "66" : C.line2}`, boxShadow: `0 0 ${60 * vp}px ${C.ok}22`, display: "flex", alignItems: "center", gap: 34 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: F.mono, fontSize: 16, color: C.dim, letterSpacing: 2.2 }}>VERIFY ANY DECISION</div>
              <div style={{ display: "flex", gap: 28, marginTop: 14, fontFamily: F.mono, fontSize: 25, alignItems: "center" }}>
                <span><span style={{ color: C.dim }}>HCS log</span> keccak → {short(decisionHash, 8, 6)}</span>
                <span style={{ color: C.ok, fontSize: 34 }}>=</span>
                <span><span style={{ color: C.dim }}>onchain</span> decisionHash {short(decisionHash, 8, 6)}</span>
              </div>
            </div>
            <Pill color={C.ok} size={26}>✓ match</Pill>
          </div>
        </div>
      </AbsoluteFill>
      <Sfx name="whoosh" at={b.start - 4} vol={0.3} />
      <Sfx name="pop" at={b.start + L * 0.3} vol={0.4} />
      <Sfx name="ok" at={vAt + 18} vol={0.55} />
      <Sfx name="ok" at={b1.start + 20} vol={0.4} />
      <Sfx name="thud" at={b1.start + 62} vol={0.5} />
    </SceneFrame>
  );
};
