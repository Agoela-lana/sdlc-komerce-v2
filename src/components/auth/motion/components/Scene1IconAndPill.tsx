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

const CHECKLIST_ITEMS = [
  { id: "plan", label: "Plan Sprint Scope", isFinal: false },
  { id: "specs", label: "Review UI/UX Specs", isFinal: false },
  { id: "qa", label: "Run QA & Testing", isFinal: false },
  { id: "deploy", label: "Deploy to Prod", isFinal: true },
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Scene1Props = {
  mode?: ThemeMode;
};

export const Scene1IconAndPill: React.FC<Scene1Props> = ({
  mode = "light",
}) => {
  const isDark = mode === "dark";
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // --- BEAT 1: Brand Squircle Pop-In & Sprint Number Flip (0..62) ---
  const iconPop = spring({
    frame: frame - 3,
    fps,
    config: { damping: 16, stiffness: 240, mass: 0.9 },
  });

  // Soft peach halo blooms behind squircle around f=16..58
  const haloIn = spring({
    frame: frame - 16,
    fps,
    config: { damping: 20, stiffness: 140 },
  });
  const haloOut = interpolate(frame, [52, 68], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const haloScale = lerp(0.55, 1.0, haloIn) * lerp(0.8, 1.0, haloOut);
  const haloOpacity = haloIn * haloOut;

  // Digit flip: 7 -> 8 (f=6..20), 8 -> 9 (f=34..49)
  const flip1 = interpolate(frame, [6, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const flip2 = interpolate(frame, [34, 50], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.76, 0, 0.24, 1),
  });

  // Motion blur spike during fast digit flips
  const digitBlur =
    (flip1 > 0.08 && flip1 < 0.88 ? Math.sin(flip1 * Math.PI) * 9 : 0) +
    (flip2 > 0.08 && flip2 < 0.92 ? Math.sin(flip2 * Math.PI) * 11 : 0);

  // Subtle playful tilt during icon pop & flip
  const iconTilt =
    interpolate(frame, [3, 18, 34, 42, 54], [-9, 2.5, 0, -5, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    }) *
    (1 - clamp01((frame - 58) / 10));

  // --- TRANSITION 1 -> 2: Squircle morphs into × -> + Action Pill (f=58..92) ---
  const morphToPill = spring({
    frame: frame - 60,
    fps,
    config: { damping: 20, stiffness: 260, mass: 0.85 },
  });

  // Rotate × (45deg) into + (0deg) at f=77..92
  const crossToPlus = spring({
    frame: frame - 76,
    fps,
    config: { damping: 14, stiffness: 280, mass: 0.7 },
  });
  const plusRotation = lerp(45, 0, crossToPlus);

  // --- BEAT 2: + Pill slides down & SDLC Checklist reveals (f=94..168) ---
  const checklistOpen = spring({
    frame: frame - 96,
    fps,
    config: { damping: 21, stiffness: 190, mass: 0.95 },
  });

  const pillWidth = lerp(320, 176, morphToPill);
  const pillHeight = lerp(320, 94, morphToPill);
  const pillRadius = lerp(74, 47, morphToPill);
  const pillOffsetY = lerp(0, 315, checklistOpen);

  const iconContentOpacity = clamp01(1 - morphToPill * 2.2);
  const plusOpacity = clamp01((morphToPill - 0.35) * 2.2);

  // --- TRANSITION 2 -> 3: Whip Zoom + Directional Blur off-left (f=168..196) ---
  const whipProgress = interpolate(frame, [168, 196], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.82, 0, 0.95, 0.45),
  });
  const cameraScale = lerp(1, 1.75, whipProgress);
  const cameraShiftX = lerp(0, -520, whipProgress);
  const whipBlur = whipProgress * 22;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "transparent",
        overflow: "hidden",
      }}
    >
      {/* Main Scene 1 & 2 Camera Rig */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: `${cameraScale}`,
          translate: `${cameraShiftX}px 0px`,
          opacity: 1 - whipProgress,
          filter: whipBlur > 0.2 ? `blur(${whipBlur}px)` : undefined,
        }}
      >
        {/* Soft Warm Komerce Halo (Peach in light mode, Ember glow in dark mode) */}
        {haloOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              width: isDark ? 580 : 530,
              height: isDark ? 580 : 530,
              borderRadius: 9999,
              background: isDark
                ? "radial-gradient(circle, rgba(249, 101, 40, 0.34) 0%, rgba(217, 67, 20, 0.12) 52%, rgba(7, 7, 9, 0) 76%)"
                : `radial-gradient(circle, ${KOMERCE_COLORS.brandHalo} 0%, rgba(253, 236, 230, 0.55) 68%, rgba(253, 236, 230, 0) 100%)`,
              scale: `${haloScale}`,
              opacity: haloOpacity,
            }}
          />
        )}

        {/* SDLC 4-Row Project Checklist (Beat 2) */}
        {checklistOpen > 0.01 && (
          <div
            style={{
              position: "absolute",
              width: 760,
              translate: `0px ${lerp(90, -70, checklistOpen)}px`,
              opacity: clamp01(checklistOpen * 1.4),
            }}
          >
            {CHECKLIST_ITEMS.map((item, idx) => {
              const rowProgress = spring({
                frame: frame - (99 + idx * 7),
                fps,
                config: { damping: 20, stiffness: 210, mass: 0.9 },
              });
              const rowY = lerp(52, 0, rowProgress);

              return (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 32,
                    padding: "36px 24px",
                    borderBottom:
                      idx < CHECKLIST_ITEMS.length - 1
                        ? `2px solid ${isDark ? "rgba(255, 255, 255, 0.10)" : KOMERCE_COLORS.divider}`
                        : "none",
                    opacity: clamp01(rowProgress * 1.25),
                    translate: `0px ${rowY}px`,
                  }}
                >
                  {/* Checkbox or Final Milestone Rocket Icon */}
                  {item.isFinal ? (
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        backgroundColor: isDark
                          ? "rgba(249, 101, 40, 0.18)"
                          : KOMERCE_COLORS.brandHalo,
                        border: isDark
                          ? "1px solid rgba(249, 101, 40, 0.35)"
                          : "none",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <svg
                        width="26"
                        height="26"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M14.5 4.5C17.8 4.2 19.8 4.2 19.8 4.2C19.8 4.2 19.8 6.2 19.5 9.5C19.1 13.1 16.5 16.2 13.5 17.8L10.2 14.5C11.8 11.5 14.9 8.9 14.5 4.5Z"
                          fill={
                            isDark
                              ? KOMERCE_COLORS.brandBright
                              : KOMERCE_COLORS.brandPrimary
                          }
                        />
                        <path
                          d="M10.2 14.5L6.5 10.8C7.8 8.3 10.6 5.2 14.5 4.5L19.5 9.5C18.8 13.4 15.7 16.2 13.2 17.5L10.2 14.5Z"
                          stroke={
                            isDark
                              ? KOMERCE_COLORS.brandBright
                              : KOMERCE_COLORS.brandPrimary
                          }
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M6.2 17.8C6.2 16 7.7 14.5 9.5 14.5C9.5 16.3 8 17.8 6.2 17.8Z"
                          fill={
                            isDark
                              ? KOMERCE_COLORS.brandSparkle
                              : KOMERCE_COLORS.brandBright
                          }
                        />
                        <circle cx="15" cy="9" r="1.6" fill="#FFFFFF" />
                      </svg>
                    </div>
                  ) : (
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        border: `3px dashed ${isDark ? "rgba(255, 255, 255, 0.34)" : KOMERCE_COLORS.checkboxStroke}`,
                        flexShrink: 0,
                      }}
                    />
                  )}

                  <span
                    style={{
                      fontSize: 44,
                      fontWeight: 600,
                      color: isDark ? "#F4F5F8" : KOMERCE_COLORS.inkPrimary,
                      letterSpacing: "-0.025em",
                    }}
                  >
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Morphing Squircle App Icon -> Floating ×/+ Action Pill */}
        <div
          style={{
            position: "relative",
            width: pillWidth,
            height: pillHeight,
            borderRadius: pillRadius,
            background: isDark
              ? "linear-gradient(155deg, #202129 0%, #14151B 100%)"
              : KOMERCE_COLORS.white,
            boxShadow: isDark
              ? "0px 28px 72px rgba(0, 0, 0, 0.68), 0px 0px 36px rgba(217, 67, 20, 0.14), inset 0px 1.5px 1px rgba(255, 255, 255, 0.14)"
              : "0px 26px 64px rgba(17, 18, 22, 0.09), 0px 6px 18px rgba(17, 18, 22, 0.05)",
            border: isDark
              ? "1.5px solid rgba(255, 255, 255, 0.12)"
              : "1.5px solid rgba(17, 18, 22, 0.04)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            scale: `${iconPop}`,
            rotate: `${iconTilt}deg`,
            translate: `0px ${pillOffsetY}px`,
          }}
        >
          {/* Beat 1 Content: Komerce SDLC Header + Flipping Sprint Counter */}
          {iconContentOpacity > 0.01 && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                opacity: iconContentOpacity,
                paddingTop: 12,
              }}
            >
              {/* Brand Row */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 4,
                }}
              >
                <KomerceMark
                  size={30}
                  color={
                    isDark
                      ? KOMERCE_COLORS.brandBright
                      : KOMERCE_COLORS.brandPrimary
                  }
                />
                <span
                  style={{
                    fontSize: 29,
                    fontWeight: 800,
                    color: isDark
                      ? KOMERCE_COLORS.brandBright
                      : KOMERCE_COLORS.brandPrimary,
                    letterSpacing: "-0.03em",
                  }}
                >
                  SDLC
                </span>
              </div>

              {/* Flipping Sprint Number Slot (7 -> 8 -> 9) */}
              <div
                style={{
                  position: "relative",
                  width: 220,
                  height: 170,
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    translate: `0px ${(1 - flip1 - flip2) * 170}px`,
                    filter:
                      digitBlur > 0.2 ? `blur(${digitBlur}px)` : undefined,
                  }}
                >
                  {["7", "8", "9"].map((num) => (
                    <div
                      key={num}
                      style={{
                        height: 170,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 158,
                        fontWeight: 900,
                        color: isDark ? "#FFFFFF" : KOMERCE_COLORS.inkPrimary,
                        letterSpacing: "-0.05em",
                        lineHeight: 1,
                      }}
                    >
                      {num}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Transition & Beat 2 Content: Rotating × -> + Icon */}
          {plusOpacity > 0.01 && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: plusOpacity,
                rotate: `${plusRotation}deg`,
              }}
            >
              <svg
                width="38"
                height="38"
                viewBox="0 0 38 38"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M19 6V32M6 19H32"
                  stroke={
                    isDark
                      ? KOMERCE_COLORS.brandBright
                      : KOMERCE_COLORS.brandPrimary
                  }
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
