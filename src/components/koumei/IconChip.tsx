import React from "react";
import { cn } from "@/lib/utils";
import { METRIC_CSS_VARS, type MetricColorKey } from "@/lib/koumei-tokens";

export interface IconChipProps {
  icon: React.ReactNode;
  color: MetricColorKey;
  size?: "sm" | "md";
  muted?: boolean;
  className?: string;
}

export const IconChip: React.FC<IconChipProps> = ({
  icon,
  color,
  size = "md",
  muted = false,
  className,
}) => {
  const vars = METRIC_CSS_VARS[color];
  const dimensionClass = size === "sm" ? "h-7 w-7" : "h-8 w-8";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[10px] transition-colors",
        dimensionClass,
        className,
      )}
      style={{
        backgroundColor: muted ? "var(--track)" : vars.soft,
        color: muted ? "var(--fg-subtle)" : vars.strong,
      }}
      aria-hidden="true"
    >
      {icon}
    </span>
  );
};
