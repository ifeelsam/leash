import { Composition, Still, continueRender, delayRender } from "remotion";
import { useEffect, useState } from "react";
import { AbsoluteFill } from "remotion";
import { Launch } from "./Launch";
import { FPS, HEIGHT, TOTAL, WIDTH } from "./timeline";
import { ready } from "./theme";
import { Backdrop } from "./ui/Backdrop";
import { Lockup, Mark } from "./ui/Logo";
import { C, F } from "./theme";

const Fonts: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => { ready.then(() => continueRender(h)); }, [h]);
  return <>{children}</>;
};

const Thumb: React.FC = () => (
  <Backdrop tint="#2a3550" glow={0.7}>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}><Lockup size={260} /></AbsoluteFill>
  </Backdrop>
);

const LogoSquare: React.FC = () => (
  <Backdrop tint="#2a3550" glow={0.55} grid={false}>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}><div style={{ marginLeft: -40, marginTop: -30 }}><Mark size={640} /></div></AbsoluteFill>
  </Backdrop>
);

const Cover: React.FC = () => (
  <Backdrop tint="#2a3550" glow={0.7}>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ marginTop: -150 }}><Lockup size={230} /></div>
      <div style={{ position: "absolute", top: 640, fontFamily: F.serif, fontStyle: "italic", fontSize: 92, color: C.bone, letterSpacing: -2 }}>Let your agent run. Not away.</div>
      <div style={{ position: "absolute", top: 800, display: "flex", gap: 16 }}>
        {["Tachi Signet", "Hedera testnet", "HCS audit trail"].map((t) => (
          <span key={t} style={{ fontFamily: F.mono, fontSize: 28, color: C.bone, border: `1.5px solid ${C.line2}`, borderRadius: 999, padding: "10px 26px" }}>{t}</span>
        ))}
      </div>
      <div style={{ position: "absolute", top: 905, fontFamily: F.mono, fontSize: 22, color: C.dim, letterSpacing: 5 }}>ONCHAIN SPENDING LIMITS FOR AI AGENTS</div>
    </AbsoluteFill>
  </Backdrop>
);

export const Root: React.FC = () => (
  <>
    <Still id="Logo" component={() => <Fonts><LogoSquare /></Fonts>} width={1024} height={1024} />
    <Still id="Cover" component={() => <Fonts><Cover /></Fonts>} width={1920} height={1080} />
    <Composition id="Launch" component={() => <Fonts><Launch /></Fonts>} durationInFrames={TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Still id="Thumb" component={() => <Fonts><Thumb /></Fonts>} width={WIDTH} height={HEIGHT} />
  </>
);
