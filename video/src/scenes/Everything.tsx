import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { C, F, ramp } from "../theme";
import { Sfx } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";

const TILES: [string, string, string][] = [
  ["3", "outcomes", "Executed · Queued · Rejected"],
  ["8", "rejection reasons", "each one explained onchain"],
  ["0", "trust in the model", "the vault decides, always"],
  ["33", "tests", "fuzzed, with a hostile adapter"],
  ["2", "chains", "Hedera testnet · Tachi signet"],
  ["HCS", "audit trail", "reasoning logged before the tx"],
  ["keccak256", "binds action to reasoning", "decisionHash in every event"],
  ["ENS", "identity", "policy, vaults and status in records"],
  ["1", "record the agent can write", "enforced by access control"],
  ["EIP-1167", "one vault per agent", "cheap clones, one factory"],
  ["live", "price data", "signals computed in code"],
  ["pause", "owner kill switch", "the next proposal is rejected"],
];

export const Everything: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const b = t.beats[0];
  const L = b.end - b.start;
  const at = (i: number) => b.start + 4 + (i * (L + 20)) / TILES.length;
  return (
    <SceneFrame t={t} tint="#27324a" glow={0.5} grid>
      <AbsoluteFill style={{ padding: "96px 100px 0" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 22 }}>
          {TILES.map(([big, label, sub], i) => {
            const p = ramp(f, at(i), 22);
            const hot = ramp(f, at(i), 10) * (1 - ramp(f, at(i) + 14, 30));
            const mono = big.length > 4;
            return (
              <div key={label} style={{ height: 250, borderRadius: 22, padding: "28px 30px", background: `linear-gradient(170deg, rgba(255,255,255,${0.03 + hot * 0.06}), ${C.panel})`, border: `1px solid rgba(242,238,229,${0.1 + hot * 0.5})`, boxShadow: `0 0 ${60 * hot}px rgba(242,238,229,.12)`, opacity: 0.1 + 0.9 * p, transform: `translateY(${(1 - p) * 26}px)` }}>
                <div style={{ fontFamily: mono ? F.mono : F.sans, fontSize: mono ? 44 : 84, fontWeight: 600, letterSpacing: mono ? -1.5 : -4, lineHeight: 1.05, height: 92, display: "flex", alignItems: "flex-end" }}>{big}</div>
                <div style={{ fontSize: 28, fontWeight: 500, letterSpacing: -0.6, marginTop: 18 }}>{label}</div>
                <div style={{ fontSize: 20, color: C.dim, marginTop: 8, lineHeight: 1.35 }}>{sub}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {TILES.map((_, i) => (<Sfx key={i} name="tick" at={at(i)} vol={0.28} />))}
      <Sfx name="swell" at={b.start} vol={0.25} />
      <Sfx name="ok" at={at(TILES.length - 1) + 14} vol={0.4} />
    </SceneFrame>
  );
};
