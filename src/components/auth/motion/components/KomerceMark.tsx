import React from "react";
import { KOMERCE_COLORS } from "../theme";

type KomerceMarkProps = {
  size?: number;
  color?: string;
};

/**
 * Crisp scalable vector recreation of the Komerce SDLC stylized cart-K logo mark.
 */
export const KomerceMark: React.FC<KomerceMarkProps> = ({
  size = 44,
  color = KOMERCE_COLORS.brandPrimary,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Two floating dots above the cart/K crossbar */}
      <circle cx="21" cy="10.5" r="2.7" fill={color} />
      <circle cx="33.5" cy="10.5" r="2.7" fill={color} />

      {/* Cart handle curving into left vertical stem of the K */}
      <path
        d="M5.5 7.5C10.5 7.5 12.5 10.5 12.5 16V36.5"
        stroke={color}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Horizontal top bar & rounded basket curve meeting stem */}
      <path
        d="M18.5 17.5H35.5C35.5 23.8 30.8 28 24.5 28H12.5"
        stroke={color}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Curved lower-right leg of the K */}
      <path
        d="M24 28C29.5 28 33.2 31.4 35.5 36.5"
        stroke={color}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
