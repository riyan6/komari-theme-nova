import React from "react";
import {
  METRIC_CSS_VARS,
  resolveThresholdColor,
  type MetricColorKey,
} from "@/lib/koumei-tokens";

interface MinimalProgressBarProps {
  value: number;
  label?: string;
  color?: MetricColorKey;
  warningThreshold?: number;
  dangerThreshold?: number;
  className?: string;
  barWidth?: string;
}

export const MinimalProgressBar: React.FC<MinimalProgressBarProps> = ({
  value,
  label,
  color = "cpu",
  warningThreshold = 70,
  dangerThreshold = 90,
  className = "",
  barWidth = "w-[96px]",
}) => {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  const resolved =
    clamped >= dangerThreshold
      ? "danger"
      : clamped >= warningThreshold
        ? "warn"
        : resolveThresholdColor(clamped, color, true);
  const vars = METRIC_CSS_VARS[resolved];

  return (
    <div className={`inline-flex items-center gap-3 font-sans ${className}`}>
      <span
        className="km-num w-12 whitespace-nowrap text-right text-[13px]"
        style={{
          color:
            resolved === "danger" || resolved === "warn"
              ? vars.strong
              : "var(--fg)",
        }}
      >
        {label ?? `${clamped.toFixed(1)}%`}
      </span>
      <div
        className={`h-1.5 ${barWidth} shrink-0 overflow-hidden rounded-full bg-[var(--track)]`}
      >
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${clamped}%`,
            background: `linear-gradient(90deg, ${vars.main}, ${vars.strong})`,
          }}
        />
      </div>
    </div>
  );
};
