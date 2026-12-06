import { C, F, OUT, ramp } from "../theme";

/**
 * Leash mark: a cord drops from the owner's hand (solid dot), turns a corner,
 * and ends in the agent's ring. `p` 0→1 draws it; `size` is the mark height in px.
 */
export const Mark: React.FC<{ p?: number; size?: number; color?: string; ring?: string }> = ({
  p = 1,
  size = 160,
  color = C.cord,
  ring = C.bone,
}) => {
  // geometry in a 100x100 box
  const cord = "M 22 14 L 22 70 Q 22 82 34 82 L 60 82";
  const len = 56 + 12 + 26 + 8;
  const draw = ramp(p, 0, 0.7, OUT);
  const ringP = ramp(p, 0.55, 0.45, OUT);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" style={{ overflow: "visible" }}>
      <circle cx="22" cy="14" r={5.5 * ramp(p, 0, 0.15, OUT)} fill={color} />
      <path d={cord} stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
      <circle
        cx="76"
        cy="82"
        r="14"
        stroke={ring}
        strokeWidth="6"
        strokeDasharray={88}
        strokeDashoffset={88 * (1 - ringP)}
        transform="rotate(-180 76 82)"
        style={{ opacity: ringP > 0 ? 1 : 0 }}
      />
    </svg>
  );
};

export const Wordmark: React.FC<{ size?: number; color?: string }> = ({ size = 120, color = C.bone }) => (
  <span style={{ fontFamily: F.sans, fontWeight: 600, fontSize: size, letterSpacing: -size * 0.045, color, lineHeight: 1 }}>leash</span>
);

export const Lockup: React.FC<{ p?: number; size?: number }> = ({ p = 1, size = 120 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: size * 0.22 }}>
    <Mark p={p} size={size * 1.15} />
    <div style={{ opacity: ramp(p, 0.5, 0.5), transform: `translateX(${(1 - ramp(p, 0.5, 0.5)) * -24}px)` }}>
      <Wordmark size={size} />
    </div>
  </div>
);
