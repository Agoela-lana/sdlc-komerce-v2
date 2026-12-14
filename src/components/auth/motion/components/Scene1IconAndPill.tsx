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
import { Scene1Checklist } from "./Scene1Checklist";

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
          <Scene1Checklist frame={frame} fps={fps} isDark={isDark} checklistOpen={checklistOpen} />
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
