import React from "react";
import { AURORA_ENABLED } from "@/lib/koumei-tokens";

export const AuroraBackdrop: React.FC = () => {
  if (!AURORA_ENABLED) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[460px] overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 80% 55% at 50% -15%, var(--accent), transparent 72%)",
        opacity: "var(--aurora-opacity-1)",
      }}
    />
  );
};
