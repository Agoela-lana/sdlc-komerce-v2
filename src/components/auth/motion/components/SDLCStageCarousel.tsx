import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { ThemeMode } from "../theme";
import { SDLC_STAGES } from "./sdlcStageItems";

const STAGE_COUNT = SDLC_STAGES.length;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const SDLCStageCarousel: React.FC<{ mode?: ThemeMode }> = ({ mode = "light" }) => {
  const isDark = mode === "dark";
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enterProgress = spring({
    frame: frame - 2,
    fps,
    config: { damping: 20, stiffness: 210, mass: 0.9 },
  });

  const scrollRaw = interpolate(frame, [8, durationInFrames - 18], [0, 7], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.32, 0.04, 0.2, 1),
  });
  const scrollPos = scrollRaw - 0.04 * Math.sin(scrollRaw * Math.PI * 2);

  const exitProgress = interpolate(frame, [durationInFrames - 14, durationInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.76, 0, 0.24, 1),
  });

  const stageScale = lerp(0.86, 1, enterProgress) * lerp(1, 1.18, exitProgress);
  const stageOpacity = clamp01(enterProgress * 1.5) * (1 - exitProgress);
  const stageBlur = exitProgress * 16;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "relative",
          width: 820,
          height: 920,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: `${stageScale}`,
          opacity: stageOpacity,
          filter: stageBlur > 0.2 ? `blur(${stageBlur}px)` : undefined,
        }}
      >
        {SDLC_STAGES.map((stage, index) => {
          let d = (index - scrollPos) % STAGE_COUNT;
          if (d > STAGE_COUNT / 2) d -= STAGE_COUNT;
          if (d < -STAGE_COUNT / 2) d += STAGE_COUNT;

          const absD = Math.abs(d);
          if (absD > 3.75) return null;

          const translateY = 128 * d - 8.2 * Math.sign(d) * Math.pow(absD, 1.92);
          const scale = 1 / (1 + 0.13 * absD);
          const opacity =
            absD <= 1
              ? lerp(1, 0.94, absD)
              : absD <= 2
                ? lerp(0.94, 0.76, absD - 1)
                : absD <= 3
                  ? lerp(0.76, 0.34, absD - 2)
                  : lerp(0.34, 0, clamp01((absD - 3) / 0.75));

          const focus = clamp01(1 - absD);
          const zIndex = Math.round(100 - absD * 20);
          const cardBgAlpha = lerp(0.86, 1, focus);
          const textGray = Math.round(lerp(96, 18, focus));
          const darkTextVal = Math.round(lerp(138, 248, focus));
          const shadowBlur = lerp(18, 48, focus);
          const shadowY = lerp(6, 18, focus);
          const shadowAlpha = lerp(0.05, 0.11, focus);
          const iconOpacity = lerp(0.58, 1, clamp01(1 - absD * 0.38));

          return (
            <div
              key={stage.id}
              style={{
                position: "absolute",
                width: 740,
                height: 164,
                borderRadius: 36,
                backgroundColor: isDark
                  ? `rgba(${Math.round(lerp(18, 28, focus))}, ${Math.round(lerp(19, 29, focus))}, ${Math.round(lerp(24, 37, focus))}, ${lerp(0.84, 0.98, focus)})`
                  : `rgba(255, 255, 255, ${cardBgAlpha})`,
                border: isDark
                  ? `1.5px solid rgba(255, 255, 255, ${lerp(0.06, 0.15, focus)})`
                  : `1.5px solid rgba(17, 18, 22, ${lerp(0.045, 0.06, focus)})`,
                boxShadow: isDark
                  ? `0px ${shadowY}px ${shadowBlur}px rgba(0, 0, 0, ${lerp(0.45, 0.72, focus)}), inset 0px 1.5px 1px rgba(255, 255, 255, ${lerp(0.04, 0.12, focus)})`
                  : `0px ${shadowY}px ${shadowBlur}px rgba(17, 18, 22, ${shadowAlpha}), 0px 2px 8px rgba(17, 18, 22, 0.04)`,
                padding: "0px 46px",
                display: "flex",
                alignItems: "center",
                gap: 34,
                translate: `0px ${translateY}px`,
                scale: `${scale}`,
                opacity,
                zIndex,
              }}
            >
              <div
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 21,
                  backgroundColor: stage.badgeColor,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  opacity: iconOpacity,
                  boxShadow:
                    focus > 0.2
                      ? `0px 8px ${isDark ? 24 : 18}px ${stage.badgeColor}${isDark ? "55" : "40"}`
                      : "none",
                }}
              >
                {stage.renderIcon()}
              </div>
              <span
                style={{
                  fontSize: 44,
                  fontWeight: focus > 0.5 ? 500 : 400,
                  color: isDark
                    ? `rgb(${darkTextVal}, ${darkTextVal}, ${Math.min(255, darkTextVal + 6)})`
                    : `rgb(${textGray}, ${textGray}, ${textGray + 4})`,
                  letterSpacing: "-0.02em",
                  whiteSpace: "nowrap",
                }}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
