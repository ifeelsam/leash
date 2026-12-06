import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { REAL } from "../data";
import { In } from "../ui/bits";
import { Dashboard, path, type Row } from "../ui/Dashboard";
import { Sfx } from "../ui/bits";
import { SceneFrame } from "../ui/SceneFrame";
import { ramp } from "../theme";

export const Demo: React.FC<{ t: SceneT }> = ({ t }) => {
  const f = useCurrentFrame();
  const [b0, b1, b2] = t.beats;
  const r1At = b0.start + 12, r1Reveal = b0.start + 60;
  const r2At = b1.start + 14, approveAt = b2.start + 52, resolveAt = approveAt + 10;
  const rows: Row[] = [
    { id: "a", at: r1At, revealAt: r1Reveal, kind: "ok", title: "Smart DCA buy · tUSD → tBTC", sub: `${REAL.tachi.executed.amountIn} tUSD → ${REAL.tachi.executed.out} tBTC`, tx: REAL.tachi.executedTx, time: "just now" },
    { id: "b", at: r2At, kind: "warn", title: "Large buy · over the approval threshold", sub: "800 tUSD > 500 · reserved", resolveAt, approveAt, tx: "c41e9a7f0", time: "just now" },
  ];
  const spent = (x: number) => (x < r1Reveal ? 0 : x < r2At ? 100 : x < r2At + 24 ? 100 + 800 * ramp(x, r2At, 24) : 900);
  const balance = (x: number) => 10000 - (x >= r1Reveal ? 100 * ramp(x, r1Reveal, 20) : 0) - (x >= resolveAt ? 800 * ramp(x, resolveAt, 24) : 0);
  const cur = path(f, [[b2.start - 36, 1500, 520], [approveAt - 8, 1128, 196], [approveAt + 14, 1128, 196]]);
  const press = ramp(f, approveAt - 3, 3) * (1 - ramp(f, approveAt + 3, 6));
  return (
    <SceneFrame t={t} tint="#243049" glow={0.45} push={0.02}>
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 96 }}>
        <In at={0} y={40} len={28}>
          <Dashboard rows={rows} spent={spent} balance={balance} cursor={f > b2.start - 36 && f < resolveAt + 50 ? { ...cur, press } : null} />
        </In>
      </AbsoluteFill>
      <Sfx name="whoosh" at={2} vol={0.3} />
      <Sfx name="pop" at={r1At} vol={0.35} />
      <Sfx name="ok" at={r1Reveal} vol={0.55} />
      <Sfx name="queue" at={r2At + 6} vol={0.55} />
      <Sfx name="tick" at={approveAt} vol={0.6} />
      <Sfx name="ok" at={resolveAt} vol={0.55} />
    </SceneFrame>
  );
};
