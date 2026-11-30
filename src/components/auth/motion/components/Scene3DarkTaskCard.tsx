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

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const Scene3DarkTaskCard: React.FC = () => {
  const frame = useCurrentFrame(); // Local frame: 0 = global 194
  const { fps } = useVideoConfig();

  // Entrance of dark task card & floating 2.5D PM micro-props
  const cardIn = spring({
    frame: frame - 4,
    fps,
    config: { damping: 18, stiffness: 210, mass: 0.9 },
  });

  const propsIn = spring({
    frame: frame - 10,
    fps,
    config: { damping: 18, stiffness: 170, mass: 0.95 },
  });

  // Cursor glides onto the dashed checkbox and clicks at local frame 48 (global ~242 / 4.03s)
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
      ? interpolate(
          frame,
          [clickFrame - 2, clickFrame + 1, clickFrame + 6],
          [1, 0.86, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        )
      : 1;

  // Radial 6-tick click burst around cursor tip on click
  const burstProgress = interpolate(
    frame,
    [clickFrame, clickFrame + 14],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    },
  );
  const burstOpacity =
    frame >= clickFrame && frame <= clickFrame + 15
      ? interpolate(
          frame,
          [clickFrame, clickFrame + 4, clickFrame + 15],
          [0, 1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        )
      : 0;

  // After click: checkbox fills with Komerce vermilion, strikethrough draws across title, 2.5D props drift down
  const completeProgress = spring({
    frame: frame - (clickFrame + 3),
    fps,
    config: { damping: 20, stiffness: 260, mass: 0.8 },
  });

  const strikeWidth = interpolate(
    frame,
    [clickFrame + 6, clickFrame + 20],
    [0, 100],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    },
  );

  const propsExit = interpolate(frame, [clickFrame + 2, clickFrame + 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  // Exit zoom-dissolve into Scene 4 white canvas (local f=72..84)
  const sceneExit = interpolate(frame, [70, 82], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.76, 0, 0.24, 1),
  });

  const gentleBob = Math.sin(frame * 0.14);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "transparent",
        overflow: "hidden",
      }}
    >
      {/* Subtle warm ambient ember glow behind dark card */}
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

      {/* Main Dark Stage Rig */}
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
        {/* Dark-Mode Task Action Card */}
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
          {/* Card Header Row: Checkbox + "Plan Sprint Scope" + Strikethrough */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 28,
              marginBottom: 42,
              paddingLeft: 8,
            }}
          >
            {/* Interactive Dashed -> Checked Komerce Orange Checkbox */}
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
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  style={{ opacity: completeProgress }}
                >
                  <path
                    d="M5 12.5L9.8 17.2L19 7.8"
                    stroke="#FFFFFF"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>

            {/* Title with Animated Strikethrough */}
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

              {/* Horizontal Strikethrough Line */}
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

          {/* 3 Tactile Action Tiles: Complete, Edit, Remove */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 22,
            }}
          >
            {/* Complete */}
            <div
              style={{
                height: 168,
                borderRadius: 30,
                backgroundColor: KOMERCE_COLORS.darkTile,
                border: "1px solid rgba(255, 255, 255, 0.06)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 18,
              }}
            >
              <svg
                width="42"
                height="42"
                viewBox="0 0 36 36"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect
                  x="4"
                  y="4"
                  width="28"
                  height="28"
                  rx="8"
                  stroke="#D4D7DF"
                  strokeWidth="2.6"
                />
                <path
                  d="M11.5 18.2L16 22.6L25 13.5"
                  stroke="#D4D7DF"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span
                style={{
                  fontSize: 27,
                  fontWeight: 500,
                  color: KOMERCE_COLORS.darkTileText,
                }}
              >
                Complete
              </span>
            </div>

            {/* Edit */}
            <div
              style={{
                height: 168,
                borderRadius: 30,
                backgroundColor: KOMERCE_COLORS.darkTile,
                border: "1px solid rgba(255, 255, 255, 0.06)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 18,
              }}
            >
              <svg
                width="40"
                height="40"
                viewBox="0 0 36 36"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M22.8 7.6L28.4 13.2L12.6 29H7V23.4L22.8 7.6Z"
                  stroke="#D4D7DF"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M19.5 11L25 16.5"
                  stroke="#D4D7DF"
                  strokeWidth="2.6"
                />
              </svg>
              <span
                style={{
                  fontSize: 27,
                  fontWeight: 500,
                  color: KOMERCE_COLORS.darkTileText,
                }}
              >
                Edit
              </span>
            </div>

            {/* Remove (Warm Komerce-Tinted Coral Danger Tile) */}
            <div
              style={{
                height: 168,
                borderRadius: 30,
                backgroundColor: KOMERCE_COLORS.darkRemoveFill,
                border: "1px solid rgba(242, 148, 121, 0.18)",
                boxShadow: "0px 10px 28px rgba(217, 67, 20, 0.16)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 18,
              }}
            >
              <svg
                width="42"
                height="42"
                viewBox="0 0 36 36"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M13 8H28C30.2 8 32 9.8 32 12V24C32 26.2 30.2 28 28 28H13L5 18L13 8Z"
                  stroke={KOMERCE_COLORS.darkRemoveText}
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M17.5 14L24.5 22M24.5 14L17.5 22"
                  stroke={KOMERCE_COLORS.darkRemoveText}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
              <span
                style={{
                  fontSize: 27,
                  fontWeight: 500,
                  color: KOMERCE_COLORS.darkRemoveText,
                }}
              >
                Remove
              </span>
            </div>
          </div>
        </div>

        {/* 4 Floating 2.5D Project-Management Micro-Props Arc Below Card */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 44,
            marginTop: 72,
            opacity: clamp01(propsIn) * (1 - propsExit),
            translate: `0px ${lerp(70, 0, propsIn) + propsExit * 130}px`,
            scale: `${lerp(0.85, 1, propsIn)}`,
          }}
        >
          {/* Prop 1: Tilted 2.5D Kanban Card */}
          <div
            style={{
              width: 118,
              height: 118,
              borderRadius: 28,
              background: "linear-gradient(145deg, #2D2E38 0%, #191A22 100%)",
              border: "1.5px solid rgba(255,255,255,0.16)",
              boxShadow: "0px 20px 38px rgba(0,0,0,0.55)",
              padding: 18,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              rotate: "-12deg",
              translate: `0px ${-16 + gentleBob * 6}px`,
            }}
          >
            <div
              style={{
                width: 44,
                height: 10,
                borderRadius: 99,
                backgroundColor: KOMERCE_COLORS.brandBright,
              }}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div
                style={{
                  width: "100%",
                  height: 9,
                  borderRadius: 99,
                  backgroundColor: "rgba(255,255,255,0.28)",
                }}
              />
              <div
                style={{
                  width: "72%",
                  height: 9,
                  borderRadius: 99,
                  backgroundColor: "rgba(255,255,255,0.16)",
                }}
              />
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 99,
                  backgroundColor: "#FF9F7A",
                }}
              />
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 99,
                  backgroundColor: "#7FA8FF",
                }}
              />
            </div>
          </div>

          {/* Prop 2: Dark 2.5D Git Merge Cube */}
          <div
            style={{
              width: 114,
              height: 114,
              borderRadius: 30,
              background: "linear-gradient(145deg, #252630 0%, #14151B 100%)",
              border: "1.5px solid rgba(255,255,255,0.14)",
              boxShadow: "0px 22px 42px rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              rotate: "6deg",
              translate: `0px ${18 - gentleBob * 5}px`,
            }}
          >
            <svg
              width="54"
              height="54"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="14"
                cy="12"
                r="5"
                stroke={KOMERCE_COLORS.brandBright}
                strokeWidth="3.2"
              />
              <circle
                cx="14"
                cy="36"
                r="5"
                stroke="#FFFFFF"
                strokeWidth="3.2"
              />
              <circle
                cx="34"
                cy="24"
                r="5"
                stroke={KOMERCE_COLORS.brandSparkle}
                strokeWidth="3.2"
              />
              <path
                d="M14 17V31M19 14C25 14 29 18 29 24"
                stroke="rgba(255,255,255,0.72)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Prop 3: Glossy Sprint Rocket Orb */}
          <div
            style={{
              width: 114,
              height: 114,
              borderRadius: 9999,
              background: `linear-gradient(145deg, ${KOMERCE_COLORS.brandBright} 0%, ${KOMERCE_COLORS.brandDeep} 100%)`,
              border: "2px solid rgba(255, 214, 196, 0.45)",
              boxShadow:
                "0px 20px 44px rgba(217, 67, 20, 0.42), inset 0px 4px 10px rgba(255,255,255,0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              rotate: "-7deg",
              translate: `0px ${14 + gentleBob * 6}px`,
            }}
          >
            <svg
              width="52"
              height="52"
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M22 7C26.5 6.6 29 6.6 29 6.6C29 6.6 29 9.1 28.6 13.6C28 19 24.4 23.4 20 25.6L10.4 16C12.6 11.6 17 8 22 7Z"
                fill="#FFFFFF"
              />
              <circle
                cx="22.5"
                cy="13.5"
                r="2.8"
                fill={KOMERCE_COLORS.brandPrimary}
              />
              <path
                d="M9 27C9 23.8 11.4 21.4 14.6 21.4C14.6 24.6 12.2 27 9 27Z"
                fill="#FFD6C4"
              />
            </svg>
          </div>

          {/* Prop 4: Tilted 2.5D Analytics / Burndown Tablet */}
          <div
            style={{
              width: 122,
              height: 102,
              borderRadius: 24,
              background: "linear-gradient(145deg, #F3F4F8 0%, #D4D8E4 100%)",
              border: "2px solid #FFFFFF",
              boxShadow: "0px 20px 40px rgba(0,0,0,0.55)",
              padding: 16,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 8,
              rotate: "12deg",
              translate: `0px ${-16 - gentleBob * 5}px`,
            }}
          >
            {[36, 56, 44, 68].map((h, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: h,
                  borderRadius: 6,
                  backgroundColor:
                    i === 3 ? KOMERCE_COLORS.brandPrimary : "#9BA3B8",
                }}
              />
            ))}
          </div>
        </div>
      </AbsoluteFill>

      {/* Crisp White-Outlined Arrow Cursor + Radial Click Burst */}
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
          {/* 6 Radial Click-Burst Ticks */}
          {burstOpacity > 0.01 && (
            <div style={{ position: "absolute", left: 4, top: 4 }}>
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const dist = lerp(14, 44, burstProgress);
                const x = Math.cos(rad) * dist;
                const y = Math.sin(rad) * dist;
                return (
                  <div
                    key={deg}
                    style={{
                      position: "absolute",
                      left: x,
                      top: y,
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

          {/* White-Outlined Pointer */}
          <div
            style={{
              scale: `${cursorScale}`,
              transformOrigin: "4px 4px",
              filter: "drop-shadow(0px 8px 16px rgba(0,0,0,0.5))",
            }}
          >
            <svg
              width="58"
              height="68"
              viewBox="0 0 28 34"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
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
