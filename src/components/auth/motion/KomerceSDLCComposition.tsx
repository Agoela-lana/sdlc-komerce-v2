import React from "react";
import { loadFont } from "@remotion/google-fonts/Inter";
import { AbsoluteFill, Sequence } from "remotion";
import { SDLCStageCarousel } from "./components/SDLCStageCarousel";
import { Scene1IconAndPill } from "./components/Scene1IconAndPill";
import { Scene3DarkTaskCard } from "./components/Scene3DarkTaskCard";
import { Scene4And5HeroCTA } from "./components/Scene4And5HeroCTA";
import { TIMING, ThemeMode } from "./theme";

const { fontFamily } = loadFont("normal", {
  weights: ["400", "500", "600", "700", "800", "900"],
  subsets: ["latin"],
});

export type KomerceSDLCSceneProps = {
  mode?: ThemeMode;
};

export const KomerceSDLCScene: React.FC<KomerceSDLCSceneProps> = ({
  mode = "light",
}) => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "transparent",
        fontFamily,
        userSelect: "none",
      }}
    >
      {/* Beats 1 & 2: Brand Icon Flip -> ×/+ Pill -> SDLC Checklist + Whip Exit */}
      <Sequence durationInFrames={TIMING.scene1Duration}>
        <Scene1IconAndPill mode={mode} />
      </Sequence>

      {/* Beat 3: Dark-Mode Task Card, 2.5D PM Props, Cursor Click & Strikethrough */}
      <Sequence
        from={TIMING.scene3Start}
        durationInFrames={TIMING.scene3Duration}
      >
        <Scene3DarkTaskCard />
      </Sequence>

      {/* Beat 4: 8-Stage Smooth Scroll-Up SDLC Workflow Carousel (Backlog -> Production) */}
      <Sequence
        from={TIMING.carouselStart}
        durationInFrames={TIMING.carouselDuration}
      >
        <SDLCStageCarousel mode={mode} />
      </Sequence>

      {/* Beats 5 & 6: Kinetic Typography Flash -> Komerce SDLC Start Sprint Hero Pan */}
      <Sequence from={TIMING.heroStart} durationInFrames={TIMING.heroDuration}>
        <Scene4And5HeroCTA mode={mode} />
      </Sequence>
    </AbsoluteFill>
  );
};
