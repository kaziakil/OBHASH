import React from "react";

/**
 * OBHASH Bespoke Brand Mark — "Compass & Horizon Aperture"
 * Represents independent human agency, upward growth, and structured inquiry.
 */
export function ObhashMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="16" stroke="currentColor" strokeWidth="2" />
      <path
        d="M8 22.5C11.5 19.5 14.5 18.5 18 18.5C21.5 18.5 24.5 19.5 28 22.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M18 7L22.5 16.5L18 14.5L13.5 16.5L18 7Z"
        fill="#B8532A"
      />
      <circle cx="18" cy="24.5" r="2" fill="currentColor" />
    </svg>
  );
}
