import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { SceneT } from "../timeline";
import { C, F, edge } from "../theme";
import { Backdrop } from "./Backdrop";
import { Captions } from "./Caption";

/** common scene shell: backdrop, slow camera push, narration audio per beat, captions, edge fades */
export const SceneFrame: React.FC<{
  t: SceneT;
  tint?: string;
  glow?: number;
  grid?: boolean;
  push?: number; // total scale gain over the scene
  fadeIn?: number;
  fadeOut?: number;
  captions?: boolean;
  children: React.ReactNode;
}> = ({ t, tint, glow, grid, push = 0.035, fadeIn = 10, fadeOut = 14, captions = true, children }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, t.dur], [1, 1 + push]);
  return (
    <AbsoluteFill style={{ opacity: edge(f, t.dur, fadeIn, fadeOut), fontFamily: F.sans, color: C.bone }}>
      <Backdrop tint={tint} glow={glow} grid={grid}>
        <AbsoluteFill style={{ transform: `scale(${z})` }}>{children}</AbsoluteFill>
      </Backdrop>
      {captions && <Captions beats={t.beats} />}
      {t.beats.map((b, i) => (
        <Sequence key={i} from={b.start} layout="none">
          <Audio src={staticFile(b.file)} volume={1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
