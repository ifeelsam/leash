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

const Og: React.FC = () => (
  <Backdrop tint="#2a3550" glow={0.7}>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ marginTop: -70 }}><Lockup size={150} /></div>
      <div style={{ position: "absolute", top: 385, fontFamily: F.serif, fontStyle: "italic", fontSize: 62, color: C.bone, letterSpacing: -1.2 }}>The chain holds the leash.</div>
      <div style={{ position: "absolute", top: 475, fontFamily: F.sans, fontSize: 26, color: C.dim, textAlign: "center", maxWidth: 900, lineHeight: 1.35 }}>Onchain spending limits for AI agents. Live on Tachi Signet and Hedera.</div>
      <div style={{ position: "absolute", top: 552, display: "flex", gap: 12 }}>
        {["Executed", "Queued", "Rejected"].map((t, i) => {
          const c = [C.ok, C.warn, C.bad][i];
          return <span key={t} style={{ fontFamily: F.mono, fontSize: 21, color: c, border: `1.5px solid ${c}66`, background: `${c}18`, borderRadius: 999, padding: "7px 20px" }}>{t}</span>;
        })}
      </div>
    </AbsoluteFill>
  </Backdrop>
);

export const Root: React.FC = () => (
  <>
    <Still id="Og" component={() => <Fonts><Og /></Fonts>} width={1200} height={630} />
    <Still id="Logo" component={() => <Fonts><LogoSquare /></Fonts>} width={1024} height={1024} />
    <Still id="Cover" component={() => <Fonts><Cover /></Fonts>} width={1920} height={1080} />
    <Composition id="Launch" component={() => <Fonts><Launch /></Fonts>} durationInFrames={TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Still id="Thumb" component={() => <Fonts><Thumb /></Fonts>} width={WIDTH} height={HEIGHT} />
  </>
);
