import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { DEMO, REAL } from "../data";
import { C, F, ramp } from "../theme";
import { In, Pill, Sfx, Type, Window } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

const REC: [string, string, string][] = [
  ["addr (Ethereum)", "0x7d2a…c91e", "ENSIP-1"],
  [`addr (Hedera · ${REAL.coinTypes.hedera})`, "0x2654…5ee2", "ENSIP-11"],
  [`addr (Tachi · ${REAL.coinTypes.tachi})`, "0x1c0f…a43f", "ENSIP-11"],
  ["agent-context", "Smart DCA · buys tBTC on a schedule", "ENSIP-26"],
  ["leash.policy", `{ maxPerTx: ${REAL.limits.maxPerTx}, dailyCap: ${REAL.limits.dailyCap} }`, "leash"],
  ["leash.hcs", DEMO.hcsTopic, "leash"],
  ["leash.status", "executed · 100 tUSD · just now", "leash"],
];

export const Ens: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const b = t.beats[0];
  const L = b.end - b.start;
  const b1 = t.beats[1];
  const okAt = b.start + L * 0.62, badAt = b1.start + 30;
  const statusHot = ramp(f, okAt + 26, 20) * (1 - ramp(f, okAt + 70, 40));
  return (
    <SceneFrame t={t} tint="#27314b" glow={0.5}>
      <AbsoluteFill>
        <In at={b.start - 6} x={-40} style={{ position: "absolute", left: 90, top: 130 }}>
          <Window title={`${DEMO.ens} · text & address records · Sepolia`} w={1010}>
            <div style={{ padding: "22px 28px 26px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 18 }}>
                <span style={{ fontSize: 46, fontWeight: 600, letterSpacing: -1.8 }}>{DEMO.ens}</span>
                <Pill color={C.ok} size={17}>resolves</Pill>
              </div>
              {REC.map(([k, v, tag], i) => {
                const isStatus = k === "leash.status";
                return (
                  <In key={k} at={b.start + (L * i) / 9} y={8} len={16}>
                    <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "13px 14px", borderRadius: 10, borderBottom: `1px solid ${C.line}`, background: isStatus ? `${C.ok}${Math.round(statusHot * 40).toString(16).padStart(2, "0")}` : "transparent" }}>
                      <span style={{ width: 310, fontFamily: F.mono, fontSize: 19, color: C.dim }}>{k}</span>
                      <span style={{ flex: 1, fontFamily: F.mono, fontSize: 20, color: C.bone, whiteSpace: "nowrap" }}>{v}</span>
                      <span style={{ fontFamily: F.mono, fontSize: 14, color: C.dim2 }}>{tag}</span>
                    </div>
                  </In>
                );
              })}
            </div>
          </Window>
        </In>
        <In at={b.start + L * 0.55} x={40} style={{ position: "absolute", left: 1150, top: 130, width: 690 }}>
          <div style={{ borderRadius: 22, padding: "30px 34px", background: C.panel, border: `1px solid ${C.line2}`, boxShadow: "0 40px 100px rgba(0,0,0,.6)" }}>
            <div style={{ fontFamily: F.mono, fontSize: 16, color: C.dim, letterSpacing: 2.2 }}>WHO CAN WRITE WHAT</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 22, fontSize: 27 }}><span>Owner</span><Pill color={C.ok} size={18}>every record</Pill></div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18, fontSize: 27 }}><span>Agent key</span><Pill color={C.warn} size={18}>leash.status only</Pill></div>
            <div style={{ height: 1, background: C.line2, margin: "26px 0 20px" }} />
            <div style={{ fontFamily: F.mono, fontSize: 19, lineHeight: 1.75, minHeight: 190 }}>
              <In at={okAt} y={8}><div style={{ color: C.dim }}>agent ▸ setText(<span style={{ color: C.bone }}>leash.status</span>)</div><div style={{ color: C.ok }}>✓ confirmed</div></In>
              <In at={badAt} y={8}><div style={{ color: C.dim, marginTop: 12 }}>agent ▸ setText(<span style={{ color: C.bone }}>leash.policy</span>)</div><div style={{ color: C.bad }}>✕ Unauthorized — owner-only record</div></In>
            </div>
          </div>
        </In>
        <In at={b.start + L * 0.8} style={{ position: "absolute", left: 90, top: 810 }}>
          <div style={{ display: "flex", gap: 14 }}>
            {["ENSIP-11 multichain addresses", "ENSIP-26 agent records", "ENSIP-25 registry link", "Enhanced Access Control"].map((s) => (<Pill key={s} color={C.bone} size={18} fill={false}>{s}</Pill>))}
          </div>
        </In>
      </AbsoluteFill>
      <Sfx name="whoosh" at={b.start - 6} vol={0.3} />
      {REC.map((_, i) => (<Sfx key={i} name="tick" at={b.start + (L * i) / 9} vol={0.2} />))}
      <Sfx name="ok" at={okAt} vol={0.5} />
      <Sfx name="thud" at={badAt + 6} vol={0.6} />
    </SceneFrame>
  );
};
