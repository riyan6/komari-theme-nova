import React from "react";
import { AURORA_ENABLED } from "@/lib/koumei-tokens";

export const AuroraBackdrop: React.FC = () => {
  if (!AURORA_ENABLED) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[720px] overflow-hidden"
      style={{
        maskImage:
          "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 52%, rgba(0,0,0,0) 100%)",
        WebkitMaskImage:
          "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 52%, rgba(0,0,0,0) 100%)",
      }}
    >
      <div
        className="absolute -left-24 -top-28 h-[520px] w-[520px] rounded-full"
        style={{
          background: "#3B82F6",
          filter: "blur(120px)",
          opacity: "var(--aurora-opacity-1)",
        }}
      />
      <div
        className="absolute left-1/2 -top-16 h-[520px] w-[520px] -translate-x-1/2 rounded-full"
        style={{
          background: "#8B5CF6",
          filter: "blur(120px)",
          opacity: "var(--aurora-opacity-2)",
        }}
      />
      <div
        className="absolute -right-24 top-10 h-[520px] w-[520px] rounded-full"
        style={{
          background: "#14B8A6",
          filter: "blur(120px)",
          opacity: "var(--aurora-opacity-3)",
        }}
      />
    </div>
  );
};
