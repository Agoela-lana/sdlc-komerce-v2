import React from "react";
import { KOMERCE_COLORS } from "../theme";

export type StageItem = {
  id: string;
  label: string;
  badgeColor: string;
  renderIcon: () => React.ReactNode;
};

export const SDLC_STAGES: StageItem[] = [
  {
    id: "backlog",
    label: "Backlog",
    badgeColor: "#C8986E",
    renderIcon: () => (
      <svg width="38" height="38" viewBox="0 0 28 28" fill="none">
        <rect x="4" y="6" width="20" height="4.5" rx="2" fill="#FFFFFF" />
        <rect x="5.5" y="12.5" width="17" height="4.2" rx="1.8" fill="#FFFFFF" fillOpacity="0.92" />
        <rect x="7.5" y="18.7" width="13" height="4" rx="1.8" fill="#FFFFFF" fillOpacity="0.82" />
      </svg>
    ),
  },
  {
    id: "request-design",
    label: "Request design",
    badgeColor: "#6BA3DB",
    renderIcon: () => (
      <svg width="36" height="36" viewBox="0 0 28 28" fill="none">
        <path
          d="M6.5 5.5H17.5L22.5 10.5V22.5C22.5 23.3 21.8 24 21 24H6.5C5.7 24 5 23.3 5 22.5V7C5 6.2 5.7 5.5 6.5 5.5Z"
          fill="#FFFFFF"
          fillOpacity="0.26"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path d="M17 5.5V11H22.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9.5 15.5H18M9.5 19.2H14.8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "process-design",
    label: "Process Design",
    badgeColor: "#9452E5",
    renderIcon: () => (
      <svg width="36" height="36" viewBox="0 0 28 28" fill="none">
        <path d="M14 5L22 13L16 19L8 11L14 5Z" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M16 19L12.5 23.5L5.5 22.5L4.5 15.5L8 11" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="13.5" cy="14.5" r="2" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: "design-complete",
    label: "Design Complete",
    badgeColor: "#6CC074",
    renderIcon: () => (
      <svg width="36" height="36" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="9.2" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFFFFF" strokeWidth="2.2" />
        <path d="M9.8 14.3L12.7 17.2L18.6 11.2" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "start-sprint",
    label: "Start Sprint",
    badgeColor: KOMERCE_COLORS.brandPrimary,
    renderIcon: () => (
      <svg width="36" height="36" viewBox="0 0 28 28" fill="none">
        <path d="M8.5 6.2C8.5 5.4 9.4 4.9 10.1 5.3L22.3 13.1C22.9 13.5 22.9 14.5 22.3 14.9L10.1 22.7C9.4 23.1 8.5 22.6 8.5 21.8V6.2Z" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: "development",
    label: "Development",
    badgeColor: "#5386E4",
    renderIcon: () => (
      <svg width="38" height="38" viewBox="0 0 28 28" fill="none">
        <path d="M10.2 9.2L5.2 14L10.2 18.8" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M17.8 9.2L22.8 14L17.8 18.8" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15.4 7.5L12.6 20.5" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "testing",
    label: "Testing",
    badgeColor: "#D97F7B",
    renderIcon: () => (
      <svg width="36" height="36" viewBox="0 0 28 28" fill="none">
        <path d="M10.5 5.5H17.5M12 5.5V11L6.8 19.6C6.1 20.7 6.9 22.2 8.2 22.2H19.8C21.1 22.2 21.9 20.7 21.2 19.6L16 11V5.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9.4 17.5H18.6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "production",
    label: "Production",
    badgeColor: "#33AE81",
    renderIcon: () => (
      <svg width="36" height="36" viewBox="0 0 28 28" fill="none">
        <path d="M17.2 5.2C20.8 4.9 22.8 4.9 22.8 4.9C22.8 4.9 22.8 6.9 22.5 10.5C22 14.8 19.2 18.2 15.8 19.9L8.1 12.2C9.8 8.8 13.2 6 17.2 5.2Z" fill="#FFFFFF" />
        <circle cx="17.6" cy="10.4" r="2.1" fill="#33AE81" />
        <path d="M6.5 21.5C6.5 19 8.5 17 11 17C11 19.5 9 21.5 6.5 21.5Z" fill="#FFFFFF" fillOpacity="0.88" />
      </svg>
    ),
  },
];
