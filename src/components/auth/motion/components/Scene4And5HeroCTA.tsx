import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { KOMERCE_COLORS, ThemeMode } from "../theme";
import { KomerceMark } from "./KomerceMark";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const SPARKLES = [
  { x: 120, y: 34, size: 7, phase: 0.4 },
  { x: 295, y: 158, size: 5, phase: 1.9 },
  { x: 470, y: 40, size: 6, phase: 3.1 },
  { x: 560, y: 146, size: 8, phase: 4.5 },
  { x: 740, y: 28, size: 6, phase: 2.3 },
];

type Scene4And5Props = {
  mode?: ThemeMode;
};

export const Scene4And5HeroCTA: React.FC<Scene4And5Props> = ({
  mode = "light",
}) => {
  const isDark = mode === "dark";
  const frame = useCurrentFrame(); // Local frame: 0..180
  const { fps } = useVideoConfig();

  // --- BEAT 4: Kinetic Typography Flash ("Ship faster" -> "Ship every sprint on time") (local 0..48) ---
  const flashIn = interpolate(frame, [4, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const flashToMain = interpolate(frame, [16, 28], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const taglineOut = interpolate(frame, [42, 54], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const flashBlur =
    frame < 24
      ? interpolate(frame, [4, 12, 24], [14, 5, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  // --- BEAT 5: Komerce SDLC Hero Pill Reveal & Dramatic Zoom-Pan Finale (local 46..180) ---
  const pillEnter = spring({
    frame: frame - 48,
    fps,
    config: { damping: 19, stiffness: 210, mass: 0.9 },
  });
  const pillEnterBlur =
    frame >= 48 && frame <= 64
      ? interpolate(frame, [48, 55, 64], [18, 9, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  // Aggressive camera punch-in onto "↑ Start Sprint" (local 84..104)
  const zoomIn = interpolate(frame, [84, 104], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.76, 0, 0.24, 1),
  });

  // Silky right-to-left hero pan from "↑ Start Sprint" across to "✦ Komerce SDLC" (local 104..168)
  const heroPan = interpolate(frame, [104, 168], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Slight zoom settle during the pan so the full Komerce SDLC brand block reads heroically
  const cameraScale = lerp(1, 2.05, zoomIn) * lerp(1, 0.88, heroPan);
  const cameraPanX = lerp(0, -490, zoomIn) + lerp(0, 680, heroPan);

  const sceneFadeIn = interpolate(frame, [0, 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "transparent",
        opacity: sceneFadeIn,
        overflow: "hidden",
      }}
    >
      {/* Beat 4: Kinetic Typography Flash */}
      {taglineOut > 0.01 && (
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: taglineOut,
          }}
        >
          {/* Brief Brand Vermilion Flash ("Ship faster") */}
          {flashToMain < 0.98 && (
            <div
              style={{
                position: "absolute",
                fontSize: 66,
                fontWeight: 700,
                color: isDark
                  ? KOMERCE_COLORS.brandBright
                  : KOMERCE_COLORS.brandPrimary,
                letterSpacing: "-0.03em",
                textShadow: isDark
                  ? "0px 0px 36px rgba(249, 101, 40, 0.45)"
                  : undefined,
                scale: `${lerp(1.26, 0.95, flashToMain)}`,
                opacity: flashIn * (1 - flashToMain),
                filter: flashBlur > 0.2 ? `blur(${flashBlur}px)` : undefined,
              }}
            >
              Ship faster
            </div>
          )}

          {/* Settled Crisp Tagline ("Ship every sprint on time") */}
          {flashToMain > 0.05 && (
            <div
              style={{
                position: "absolute",
                fontSize: 54,
                fontWeight: 500,
                color: isDark ? "#F5F7FA" : KOMERCE_COLORS.inkPrimary,
                letterSpacing: "-0.025em",
                scale: `${lerp(0.92, 1, flashToMain)}`,
                opacity: clamp01((flashToMain - 0.15) * 1.25),
              }}
            >
              Ship every sprint on time
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* Beat 5: Hero Komerce SDLC Pill + Camera Pan Rig */}
      {frame >= 46 && (
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scale: `${cameraScale}`,
            translate: `${cameraPanX}px 0px`,
          }}
        >
          {/* Hero Komerce Vermilion-Orange Gradient Pill */}
          <div
            style={{
              position: "relative",
              width: 880,
              height: 204,
              borderRadius: 102,
              background: `linear-gradient(135deg, ${KOMERCE_COLORS.brandBright} 0%, ${KOMERCE_COLORS.brandPrimary} 52%, ${KOMERCE_COLORS.brandDeep} 100%)`,
              boxShadow: isDark
                ? "0px 28px 90px rgba(249, 101, 40, 0.42), 0px 8px 32px rgba(0, 0, 0, 0.55), inset 0px 2px 2px rgba(255, 255, 255, 0.42)"
                : "0px 28px 64px rgba(217, 67, 20, 0.34), inset 0px 2px 2px rgba(255, 255, 255, 0.36)",
              padding: "0px 44px 0px 52px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              overflow: "hidden",
              translate: `${lerp(420, 0, pillEnter)}px 0px`,
              scale: `${lerp(0.92, 1, pillEnter)}`,
              opacity: clamp01(pillEnter * 1.6),
              filter:
                pillEnterBlur > 0.2 ? `blur(${pillEnterBlur}px)` : undefined,
            }}
          >
            {/* Subtle glossy top sheen inside gradient pill */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "radial-gradient(65% 80% at 22% 0%, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0) 70%)",
                pointerEvents: "none",
              }}
            />

            {/* Subtle Twinkling Micro-Sparkles */}
            {SPARKLES.map((s, idx) => {
              const twinkle = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(frame * 0.2 + s.phase));
              return (
                <div
                  key={idx}
                  style={{
                    position: "absolute",
                    left: s.x,
                    top: s.y,
                    width: s.size,
                    height: s.size,
                    borderRadius: 9999,
                    backgroundColor: KOMERCE_COLORS.brandSparkle,
                    opacity: twinkle,
                    pointerEvents: "none",
                  }}
                />
              );
            })}

            {/* Left Brand Block: 4-Point Sparkle + Komerce Mark + "Komerce SDLC" */}
            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                gap: 24,
              }}
            >
              {/* Crisp 4-Point Sparkle Icon */}
              <svg
                width="54"
                height="54"
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M24 4C25.5 16.5 31.5 22.5 44 24C31.5 25.5 25.5 31.5 24 44C22.5 31.5 16.5 25.5 4 24C16.5 22.5 22.5 16.5 24 4Z"
                  fill={KOMERCE_COLORS.brandSparkle}
                />
              </svg>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <KomerceMark size={38} color="#FFFFFF" />
                  <span
                    style={{
                      fontSize: 44,
                      fontWeight: 700,
                      color: "#FFFFFF",
                      letterSpacing: "-0.025em",
                      lineHeight: 1.08,
                    }}
                  >
                    Komerce SDLC
                  </span>
                </div>
                <span
                  style={{
                    fontSize: 27,
                    fontWeight: 400,
                    color: "rgba(255, 255, 255, 0.88)",
                    letterSpacing: "-0.01em",
                  }}
                >
                  Ship every sprint on time
                </span>
              </div>
            </div>

            {/* Right Frosted Translucent CTA Button ("↑ Start Sprint") */}
            <div
              style={{
                position: "relative",
                height: 98,
                padding: "0px 32px",
                borderRadius: 9999,
                backgroundColor: "rgba(255, 255, 255, 0.22)",
                border: "1.8px solid rgba(255, 255, 255, 0.36)",
                boxShadow: "inset 0px 1.5px 1px rgba(255, 255, 255, 0.35)",
                display: "flex",
                alignItems: "center",
                gap: 14,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M10 15V5M10 5L5.5 9.5M10 5L14.5 9.5"
                    stroke={KOMERCE_COLORS.brandPrimary}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span
                style={{
                  fontSize: 31,
                  fontWeight: 600,
                  color: "#FFFFFF",
                  letterSpacing: "-0.015em",
                  whiteSpace: "nowrap",
                }}
              >
                Start Sprint
              </span>
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
