import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { KOMERCE_COLORS } from "../theme";
import { Scene3ActionTiles, Scene3FloatingProps } from "./Scene3PropsAndTiles";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const Scene3DarkTaskCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardIn = spring({ frame: frame - 4, fps, config: { damping: 18, stiffness: 210, mass: 0.9 } });
  const propsIn = spring({ frame: frame - 10, fps, config: { damping: 18, stiffness: 170, mass: 0.95 } });

  const clickFrame = 48;
  const cursorEnter = interpolate(frame, [14, 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const cursorToCheck = interpolate(frame, [32, clickFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.32, 0, 0.2, 1),
  });

  const cursorX = lerp(310, 205, cursorToCheck);
  const cursorY = lerp(890, 720, cursorToCheck);
  const cursorScale =
    frame >= clickFrame - 2 && frame <= clickFrame + 6
      ? interpolate(frame, [clickFrame - 2, clickFrame + 1, clickFrame + 6], [1, 0.86, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const burstProgress = interpolate(frame, [clickFrame, clickFrame + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const burstOpacity =
    frame >= clickFrame && frame <= clickFrame + 15
      ? interpolate(frame, [clickFrame, clickFrame + 4, clickFrame + 15], [0, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const completeProgress = spring({
    frame: frame - (clickFrame + 3),
    fps,
    config: { damping: 20, stiffness: 260, mass: 0.8 },
  });
  const strikeWidth = interpolate(frame, [clickFrame + 6, clickFrame + 20], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const propsExit = interpolate(frame, [clickFrame + 2, clickFrame + 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const sceneExit = interpolate(frame, [70, 82], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.76, 0, 0.24, 1),
  });

  const gentleBob = Math.sin(frame * 0.14);

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "47%",
          width: 760,
          height: 520,
          transform: "translate(-50%, -50%)",
          borderRadius: 9999,
          background:
            "radial-gradient(circle, rgba(217, 67, 20, 0.16) 0%, rgba(217, 67, 20, 0.04) 48%, rgba(8, 8, 10, 0) 74%)",
          opacity: cardIn * (1 - sceneExit),
        }}
      />

      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          scale: `${lerp(0.86, 1, cardIn) * lerp(1, 1.18, sceneExit)}`,
          opacity: clamp01(cardIn * 1.4) * (1 - sceneExit),
          filter: sceneExit > 0.05 ? `blur(${sceneExit * 16}px)` : undefined,
        }}
      >
        <div
          style={{
            width: 820,
            borderRadius: 46,
            backgroundColor: KOMERCE_COLORS.darkCard,
            border: `2px solid ${KOMERCE_COLORS.darkCardBorder}`,
            boxShadow:
              "0px 32px 84px rgba(0, 0, 0, 0.65), inset 0px 1.5px 1px rgba(255, 255, 255, 0.08)",
            padding: "46px 42px 42px 42px",
            marginTop: -90,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 28, marginBottom: 42, paddingLeft: 8 }}>
            <div
              style={{
                position: "relative",
                width: 46,
                height: 46,
                borderRadius: 14,
                border:
                  completeProgress > 0.3
                    ? `2.5px solid ${KOMERCE_COLORS.brandPrimary}`
                    : "3px dashed rgba(255, 255, 255, 0.42)",
                backgroundColor: `rgba(217, 67, 20, ${completeProgress})`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                scale: `${1 + Math.sin(completeProgress * Math.PI) * 0.14}`,
                flexShrink: 0,
              }}
            >
              {completeProgress > 0.1 && (
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" style={{ opacity: completeProgress }}>
                  <path d="M5 12.5L9.8 17.2L19 7.8" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>

            <div style={{ position: "relative", display: "inline-block" }}>
              <span
                style={{
                  fontSize: 48,
                  fontWeight: 700,
                  color: "#FFFFFF",
                  letterSpacing: "-0.025em",
                  opacity: lerp(1, 0.46, completeProgress),
                }}
              >
                Plan Sprint Scope
              </span>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: "54%",
                  height: 4.5,
                  width: `${strikeWidth}%`,
                  borderRadius: 4,
                  backgroundColor: KOMERCE_COLORS.brandBright,
                }}
              />
            </div>
          </div>

          <Scene3ActionTiles />
        </div>

        <Scene3FloatingProps propsIn={propsIn} propsExit={propsExit} gentleBob={gentleBob} />
      </AbsoluteFill>

      {cursorEnter > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            translate: `${cursorX}px ${cursorY}px`,
            opacity: cursorEnter * (1 - sceneExit),
            pointerEvents: "none",
            zIndex: 40,
          }}
        >
          {burstOpacity > 0.01 && (
            <div style={{ position: "absolute", left: 4, top: 4 }}>
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const dist = lerp(14, 44, burstProgress);
                return (
                  <div
                    key={deg}
                    style={{
                      position: "absolute",
                      left: Math.cos(rad) * dist,
                      top: Math.sin(rad) * dist,
                      width: 14,
                      height: 3.5,
                      borderRadius: 4,
                      backgroundColor: KOMERCE_COLORS.brandSparkle,
                      transform: `translate(-50%, -50%) rotate(${deg}deg)`,
                      opacity: burstOpacity,
                    }}
                  />
                );
              })}
            </div>
          )}

          <div
            style={{
              scale: `${cursorScale}`,
              transformOrigin: "4px 4px",
              filter: "drop-shadow(0px 8px 16px rgba(0,0,0,0.5))",
            }}
          >
            <svg width="58" height="68" viewBox="0 0 28 34" fill="none">
              <path
                d="M3.2 2.4L3.2 26.8L9.6 20.8L14.1 30.6L18.1 28.8L13.6 19.0L22.2 19.0L3.2 2.4Z"
                fill="#111216"
                stroke="#FFFFFF"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
