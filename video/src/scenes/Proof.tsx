import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { REAL } from "../data";
import { C, F, ramp } from "../theme";
import { In, Pill, Sfx, Window } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

const Bar: React.FC<{ label: string; value: string; frac: number; p: number; hot?: boolean }> = ({ label, value, frac, p, hot }) => (
  <div style={{ marginTop: 22 }}>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 23 }}>
      <span style={{ color: C.dim }}>{label}</span><span style={{ fontFamily: F.mono }}>{value}</span>
    </div>
    <div style={{ height: 10, borderRadius: 99, background: "rgba(255,255,255,.07)", marginTop: 10, overflow: "hidden" }}>
      <div style={{ width: `${frac * p * 100}%`, height: "100%", borderRadius: 99, background: hot ? C.warn : C.bone, boxShadow: `0 0 18px ${hot ? C.warn : C.bone}66` }} />
    </div>
  </div>
);

export const Proof: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const b = t.beats[0];
  const names = REAL.testNames;
  const run0 = 14, runLen = 190;
  const n = Math.min(names.length, Math.floor(((f - run0) / runLen) * names.length) + 1);
  const shown = f < run0 ? [] : names.slice(0, n);
  const vis = shown.slice(-17);
  const done = n >= names.length;
  const bars = ramp(f, run0 + runLen + 6, 40);
  return (
    <SceneFrame t={t} tint="#27324a" glow={0.5}>
      <AbsoluteFill>
        <In at={2} x={-40} style={{ position: "absolute", left: 90, top: 150 }}>
          <Window title="forge test" w={1000}>
            <div style={{ padding: "22px 30px", fontFamily: F.mono, fontSize: 20.5, lineHeight: "33px", height: 640, overflow: "hidden" }}>
              {vis.map((nm, i) => {
                const idx = shown.length - vis.length + i;
                const fresh = idx === shown.length - 1 && !done;
                return (
                  <div key={nm} style={{ whiteSpace: "nowrap", color: nm.includes("reject") ? "#ff9b9b" : nm.includes("Fuzz") ? C.warn : C.dim, opacity: fresh ? 1 : 0.92 }}>
                    <span style={{ color: C.ok }}>[PASS]</span> {nm}()
                  </div>
                );
              })}
              {done && <div style={{ marginTop: 14, color: C.ok, fontWeight: 600 }}>Suite result: ok. 33 passed; 0 failed; 0 skipped</div>}
            </div>
          </Window>
        </In>
        <In at={10} x={40} style={{ position: "absolute", left: 1140, top: 150, width: 690 }}>
          <div style={{ borderRadius: 24, padding: "34px 38px", background: C.panel, border: `1px solid ${done ? C.ok + "66" : C.line2}`, boxShadow: `0 40px 100px rgba(0,0,0,.6), 0 0 ${done ? 80 : 0}px ${C.ok}22` }}>
            <div style={{ fontFamily: F.mono, fontSize: 16, color: C.dim, letterSpacing: 2.2 }}>FOUNDRY</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 8 }}>
              <span style={{ fontSize: 140, fontWeight: 600, letterSpacing: -7, fontVariantNumeric: "tabular-nums", color: done ? C.ok : C.bone }}>{shown.length}</span>
              <span style={{ fontSize: 44, color: C.dim }}>/ {REAL.tests} passing</span>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
              <Pill color={C.bad} size={17}>8 rejection reasons</Pill><Pill color={C.warn} size={17}>fuzzed daily cap</Pill><Pill color={C.bone} size={17} fill={false}>malicious adapter</Pill>
            </div>
          </div>
          <div style={{ marginTop: 26, borderRadius: 24, padding: "30px 38px 34px", background: C.panel, border: `1px solid ${C.line2}`, boxShadow: "0 40px 100px rgba(0,0,0,.6)", opacity: 0.25 + 0.75 * bars }}>
            <div style={{ fontFamily: F.mono, fontSize: 16, color: C.dim, letterSpacing: 2.2 }}>BUILT TO FIT A 1,000,000 GAS CAP ON BITCOIN SIGNET</div>
            <Bar label="LeashVault" value={`${REAL.sizes.vault.toLocaleString("en-US")} B`} frac={REAL.sizes.vault / 4800} p={bars} />
            <Bar label="LeashPolicy" value={`${REAL.sizes.policy.toLocaleString("en-US")} B`} frac={REAL.sizes.policy / 4800} p={bars} />
            <Bar label="deploy gas" value={`${REAL.sizes.deployGas.toLocaleString("en-US")} / 1,000,000`} frac={REAL.sizes.deployGas / REAL.sizes.gasCap} p={bars} hot />
          </div>
        </In>
      </AbsoluteFill>
      {names.map((_, i) => (i % 3 === 0 ? <Sfx key={i} name="tick" at={run0 + (i / names.length) * runLen} vol={0.18} /> : null))}
      <Sfx name="ok" at={run0 + runLen} vol={0.55} />
      <Sfx name="whoosh" at={run0 + runLen + 6} vol={0.25} />
    </SceneFrame>
  );
};
