import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { REAL } from "../data";
import { C, F, ramp } from "../theme";
import { Chip, In, Pill, Sfx } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

const Card: React.FC<{ x: number; y: number; w: number; h?: number; children: React.ReactNode; glow?: string }> = ({ x, y, w, h, children, glow }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 24, padding: 32, background: `linear-gradient(160deg, ${C.panel2}, ${C.panel})`, border: `1px solid ${C.line2}`, boxShadow: `0 40px 100px rgba(0,0,0,.6)${glow ? `, 0 0 90px ${glow}` : ""}` }}>{children}</div>
);
const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ fontFamily: F.mono, fontSize: 16, color: C.dim, letterSpacing: 2.2, marginBottom: 14 }}>{children}</div>;

/** animated link: dashed line with travelling dot */
const Wire: React.FC<{ x1: number; y1: number; x2: number; y2: number; at: number; color?: string; label?: string }> = ({ x1, y1, x2, y2, at, color = C.bone, label }) => {
  const f = useCurrentFrame();
  const p = ramp(f, at, 30);
  const loop = ((f - at) % 70) / 70;
  const px = x1 + (x2 - x1) * p, py = y1 + (y2 - y1) * p;
  return (
    <>
      <svg style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }} width="1920" height="1080">
        <line x1={x1} y1={y1} x2={px} y2={py} stroke={color} strokeOpacity="0.45" strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round" />
        {p >= 1 && <circle cx={x1 + (x2 - x1) * loop} cy={y1 + (y2 - y1) * loop} r="6" fill={color} style={{ filter: `drop-shadow(0 0 10px ${color})` }} />}
      </svg>
      {label && <div style={{ position: "absolute", left: (x1 + x2) / 2 - 90, top: (y1 + y2) / 2 - 44, width: 180, textAlign: "center", fontFamily: F.mono, fontSize: 18, color, opacity: p }}>{label}</div>}
    </>
  );
};

export const How: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const [b0, b1, b2] = t.beats;
  const rules: [string, string][] = [
    ["max per trade", `${REAL.limits.maxPerTx} tUSD`],
    ["daily cap", `${REAL.limits.dailyCap} tUSD`],
    ["approval needed above", `${REAL.limits.approvalThreshold} tUSD`],
    ["max slippage", "1.00%"],
    ["cooldown", "enforced"],
    ["tokens + exchanges", "allow-list"],
  ];
  const stats = [`${REAL.tests} Foundry tests`, "fuzzed daily cap", "no delegatecall", "exact-amount approvals", "balance-checked swaps", "EIP-1167 clones"];
  return (
    <SceneFrame t={t} tint="#27324a" glow={0.5}>
      <AbsoluteFill>
        {/* owner */}
        <In at={b0.start - 8}><Card x={110} y={250} w={380} glow="#ffffff10">
          <Label>OWNER</Label>
          <div style={{ fontSize: 44, fontWeight: 600, letterSpacing: -1.4, color: C.bone }}>You</div>
          <div style={{ fontSize: 23, color: C.dim, marginTop: 14, lineHeight: 1.45 }}>Sets limits. Approves big moves. Pauses. Withdraws.</div>
        </Card></In>
        {/* vault + policy */}
        <In at={b0.start + 14} y={30}><Card x={600} y={150} w={720} h={560} glow="#ffffff12">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div><Label>CONTRACT</Label><div style={{ fontSize: 46, fontWeight: 600, letterSpacing: -1.6 }}>LeashVault</div></div>
            <Pill color={C.ok} size={18}>holds the funds</Pill>
          </div>
          <div style={{ height: 1, background: C.line2, margin: "26px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20 }}>
            <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: -1 }}>LeashPolicy</div>
            <Pill color={C.warn} size={18}>enforces every limit</Pill>
          </div>
          {rules.map(([k, v], i) => (
            <In key={k} at={b1.start + i * 9} y={10} len={16}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "11px 0", fontSize: 23, borderBottom: i < rules.length - 1 ? `1px solid ${C.line}` : "none" }}>
                <span style={{ color: C.dim }}>{k}</span><span style={{ fontFamily: F.mono, color: C.bone }}>{v}</span>
              </div>
            </In>
          ))}
        </Card></In>
        {/* agent */}
        <In at={b0.start + 60}><Card x={1430} y={250} w={380}>
          <Label>AGENT KEY</Label>
          <div style={{ fontSize: 44, fontWeight: 600, letterSpacing: -1.4 }}>Agent</div>
          <div style={{ fontSize: 23, color: C.dim, marginTop: 14, lineHeight: 1.45 }}>Can only call <span style={{ fontFamily: F.mono, color: C.bone }}>propose()</span>. Never touches funds.</div>
        </Card></In>
        <Wire x1={490} y1={380} x2={600} y2={380} at={b0.start + 10} label="rules" />
        <Wire x1={1430} y1={380} x2={1320} y2={380} at={b0.start + 66} label="propose" color={C.warn} />
        {/* dex */}
        <In at={b1.start + 40}>
          <div style={{ position: "absolute", left: 790, top: 770, display: "flex", gap: 16, alignItems: "center" }}>
            <span style={{ fontFamily: F.mono, fontSize: 18, color: C.dim }}>▼ only through allowed adapters</span>
            <Chip>MiniAMMAdapter</Chip>
          </div>
        </In>
        {/* stats */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 880, display: "flex", gap: 14, justifyContent: "center" }}>
          {stats.map((s, i) => (<In key={s} at={b2.start + i * 8} y={12} len={16}><Chip>{s}</Chip></In>))}
        </div>
      </AbsoluteFill>
      <Sfx name="pop" at={b0.start - 4} vol={0.45} />
      <Sfx name="whoosh" at={b0.start + 14} vol={0.3} />
      <Sfx name="pop" at={b0.start + 62} vol={0.45} />
      {rules.map((_, i) => (<Sfx key={i} name="tick" at={b1.start + i * 9} vol={0.25} />))}
      <Sfx name="ok" at={b2.start + 8} vol={0.3} />
    </SceneFrame>
  );
};
