import React from "react";
import { cn } from "@/lib/utils";

export interface StatusDotProps {
  status: "online" | "offline" | "accent";
  size?: number;
  className?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({
  status,
  size = 8,
  className,
}) => {
  const isAnimated = status === "online" || status === "accent";
  const color =
    status === "offline"
      ? "var(--c-danger)"
      : status === "accent"
        ? "var(--accent)"
        : "var(--c-ok)";
  const halo =
    status === "offline"
      ? "transparent"
      : status === "accent"
        ? "0 0 0 3px rgba(59, 130, 246, 0.28)"
        : "0 0 0 3px rgba(34, 197, 94, 0.28)";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block shrink-0 rounded-full",
        isAnimated && "km-breathe",
        className,
      )}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        boxShadow: halo,
      }}
    />
  );
};
