import { AbsoluteFill, Sequence } from "remotion";
import { TIMELINE } from "./timeline";
import { Agent } from "./scenes/Agent";
import { Attack } from "./scenes/Attack";
import { Chains } from "./scenes/Chains";
import { Close } from "./scenes/Close";
import { Cold } from "./scenes/Cold";
import { Demo } from "./scenes/Demo";
import { Ens } from "./scenes/Ens";
import { How } from "./scenes/How";
import { LogoReveal } from "./scenes/LogoReveal";
import { Everything } from "./scenes/Everything";
import { Fleet } from "./scenes/Fleet";
import { Proof } from "./scenes/Proof";
import { Outcomes } from "./scenes/Outcomes";

const MAP: Record<string, React.FC<{ t: (typeof TIMELINE)[number] }>> = {
  cold: Cold, logo: LogoReveal, how: How, proof: Proof, fleet: Fleet, everything: Everything, outcomes: Outcomes, agent: Agent, demo: Demo, attack: Attack, chains: Chains, ens: Ens, close: Close,
};

export const Launch: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {TIMELINE.map((t) => {
      const S = MAP[t.id];
      return (
        <Sequence key={t.id} from={t.start} durationInFrames={t.dur}>
          <S t={t} />
        </Sequence>
      );
    })}
  </AbsoluteFill>
);
