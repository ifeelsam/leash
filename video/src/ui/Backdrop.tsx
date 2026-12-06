import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C } from "../theme";

/** ink background with a soft key light, fine grid and animated film grain. `tint` shifts the glow (e.g. red on reject). */
export const Backdrop: React.FC<{ tint?: string; glow?: number; grid?: boolean; children?: React.ReactNode }> = ({
  tint = "#2b3a55",
  glow = 0.55,
  grid = true,
  children,
}) => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 2) % 24;
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1100px 700px at 50% 38%, ${tint}${Math.round(glow * 255)
            .toString(16)
            .padStart(2, "0")}, transparent 70%)`,
        }}
      />
      {grid && (
        <AbsoluteFill
          style={{
            backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
            backgroundSize: "96px 96px",
            maskImage: "radial-gradient(900px 600px at 50% 45%, black, transparent 80%)",
            WebkitMaskImage: "radial-gradient(900px 600px at 50% 45%, black, transparent 80%)",
            opacity: 0.55,
          }}
        />
      )}
      {children}
      <AbsoluteFill style={{ boxShadow: "inset 0 0 280px 60px rgba(0,0,0,0.75)", pointerEvents: "none" }} />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.22 }}>
        <filter id={`n${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#n${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};
