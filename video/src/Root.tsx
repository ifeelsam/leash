import { Composition, Still, continueRender, delayRender } from "remotion";
import { useEffect, useState } from "react";
import { AbsoluteFill } from "remotion";
import { Launch } from "./Launch";
import { FPS, HEIGHT, TOTAL, WIDTH } from "./timeline";
import { ready } from "./theme";
import { Backdrop } from "./ui/Backdrop";
import { Lockup } from "./ui/Logo";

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

export const Root: React.FC = () => (
  <>
    <Composition id="Launch" component={() => <Fonts><Launch /></Fonts>} durationInFrames={TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Still id="Thumb" component={() => <Fonts><Thumb /></Fonts>} width={WIDTH} height={HEIGHT} />
  </>
);
