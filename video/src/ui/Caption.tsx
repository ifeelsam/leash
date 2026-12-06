import { useCurrentFrame } from "remotion";
import type { Beat } from "../timeline";
import { C, F, ramp } from "../theme";

/** lower-third captions from the narration beats (also keeps the video readable on mute) */
export const Captions: React.FC<{ beats: Beat[] }> = ({ beats }) => {
  const f = useCurrentFrame();
  const b = beats.find((x) => f >= x.start - 2 && f <= x.end + 12);
  if (!b) return null;
  const p = Math.min(ramp(f, b.start - 2, 10), 1 - ramp(f, b.end + 2, 10));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 58, display: "flex", justifyContent: "center", opacity: p, transform: `translateY(${(1 - p) * 8}px)` }}>
      <div style={{ fontFamily: F.sans, fontSize: 31, fontWeight: 400, color: C.bone, letterSpacing: -0.2, textAlign: "center", maxWidth: 1360, lineHeight: 1.3, textShadow: "0 2px 24px rgba(0,0,0,.9)" }}>
        {b.text}
      </div>
    </div>
  );
};
