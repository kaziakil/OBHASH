import React from "react";

export interface AuroraBackgroundProps {
  children?: React.ReactNode;
  className?: string;
}

export function AuroraBackground({ children, className = "" }: AuroraBackgroundProps) {
  const backdrop = (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Violet #7C6CFF */}
      <div
        className="ai-aurora-blob absolute -top-36 -left-28 h-[34rem] w-[34rem] rounded-full opacity-[0.38] blur-[90px]"
        style={{
          background: "#7C6CFF",
          animationDelay: "0s",
        }}
      />
      {/* Cyan #18b6c9 */}
      <div
        className="ai-aurora-blob absolute top-[22%] -right-28 h-[30rem] w-[30rem] rounded-full opacity-[0.25] blur-[90px]"
        style={{
          background: "#18b6c9",
          animationDelay: "-7s",
        }}
      />
      {/* Pink #d1458b */}
      <div
        className="ai-aurora-blob absolute -bottom-36 left-[28%] h-[28rem] w-[28rem] rounded-full opacity-[0.18] blur-[90px]"
        style={{
          background: "#d1458b",
          animationDelay: "-13s",
        }}
      />
    </div>
  );

  if (!children) {
    return backdrop;
  }

  return (
    <div className={`relative min-h-screen overflow-x-hidden ${className}`.trim()}>
      {backdrop}
      {children}
    </div>
  );
}
