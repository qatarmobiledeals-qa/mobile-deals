"use client";

import React, { useId } from "react";

interface PointsCoinIconProps {
  className?: string;
}

/**
 * Crisp glossy gold coin icon inspired by classic loyalty reward coins.
 * Uses unique SVG gradient IDs per instance so multiple coins on a page render identically.
 */
export function PointsCoinIcon({ className = "w-5 h-5" }: PointsCoinIconProps) {
  const uid = useId().replace(/:/g, "");
  const rimGrad = `coin-rim-${uid}`;
  const faceGrad = `coin-face-${uid}`;
  const shineGrad = `coin-shine-${uid}`;
  const sweepGrad = `coin-sweep-${uid}`;
  const clipId = `coin-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={rimGrad} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF08A" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={faceGrad} x1="14" y1="12" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA8C00" />
        </linearGradient>
        <linearGradient id={shineGrad} x1="16" y1="8" x2="48" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={sweepGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <circle cx="32" cy="32" r="29" />
        </clipPath>
      </defs>

      {/* Outer metallic gold rim */}
      <circle cx="32" cy="32" r="30" fill={`url(#${rimGrad})`} />

      {/* Subtle recessed inner shadow ring */}
      <circle cx="32" cy="32" r="24.5" fill="#B45309" fillOpacity="0.35" />

      {/* Main coin face */}
      <circle cx="32" cy="32" r="23.5" fill={`url(#${faceGrad})`} />

      {/* Glossy top-half reflection */}
      <path
        d="M11.5 29C13 17.5 21.8 9 32 9C42.2 9 50.8 17.2 52.4 28.5C46 25.2 39.2 23.6 32 23.6C24.8 23.6 18 25.4 11.5 29Z"
        fill={`url(#${shineGrad})`}
      />

      {/* Subtle embossed shadow behind emblem */}
      <g transform="translate(1.2, 1.5)" opacity="0.45">
        <path
          d="M32 15.5V48.5M38.5 23.5C38.5 20.5 35.6 18.5 32 18.5C28.1 18.5 25.5 20.4 25.5 23.2C25.5 26.2 28.2 27.6 32.2 28.6C36.4 29.6 39.5 31.3 39.5 35.3C39.5 38.9 36.2 41.3 32 41.3C27.8 41.3 24.8 39.1 24.8 35.8"
          stroke="#92400E"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Embossed bright gold "$" emblem */}
      <path
        d="M32 15.5V48.5M38.5 23.5C38.5 20.5 35.6 18.5 32 18.5C28.1 18.5 25.5 20.4 25.5 23.2C25.5 26.2 28.2 27.6 32.2 28.6C36.4 29.6 39.5 31.3 39.5 35.3C39.5 38.9 36.2 41.3 32 41.3C27.8 41.3 24.8 39.1 24.8 35.8"
        stroke="#FFFBEB"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle diagonal metallic shine sweep clipped neatly to coin */}
      <g clipPath={`url(#${clipId})`}>
        <g className="coin-sheen-band">
          <polygon
            points="18,-6 34,-6 14,70 -2,70"
            fill={`url(#${sweepGrad})`}
          />
        </g>
      </g>
    </svg>
  );
}
