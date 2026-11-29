import React, { useId } from "react";
import { cn } from "@/lib/utils";
import {
  METRIC_CSS_VARS,
  resolveThresholdColor,
  type MetricColorKey,
} from "@/lib/koumei-tokens";

export interface RingGaugeProps {
  value: number;
  size?: number;
  stroke?: number;
  color: MetricColorKey;
  center?: React.ReactNode;
  sublabel?: React.ReactNode;
  muted?: boolean;
  disableThresholds?: boolean;
  className?: string;
}

export const RingGauge: React.FC<RingGaugeProps> = ({
  value,
  size = 64,
  stroke = 6,
  color,
  center,
  sublabel,
  muted = false,
  disableThresholds = false,
  className,
}) => {
  const uid = useId().replace(/:/g, "");
  const gradId = `km-ring-${uid}`;

  const safeValue = Number.isFinite(value)
    ? Math.min(100, Math.max(0, value))
    : 0;
  const resolvedKey = resolveThresholdColor(
    safeValue,
    color,
    disableThresholds || muted,
  );
  const vars = METRIC_CSS_VARS[resolvedKey];

  const half = size / 2;
  const radius = Math.max(4, half - stroke / 2);
  const circumference = 2 * Math.PI * radius;
  const visualValue = safeValue > 0 && safeValue < 2 ? 2 : safeValue;
  const dashOffset =
    muted || safeValue <= 0
      ? circumference
      : circumference * (1 - visualValue / 100);

  const defaultCenterClass =
    size >= 140
      ? "km-display-num text-[32px] leading-none"
      : size >= 88
        ? "km-num text-[20px] font-bold leading-none"
        : size >= 48
          ? "km-num text-[13px] font-semibold leading-none"
          : "km-num text-[11px] font-semibold leading-none";

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center select-none",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={vars.main} />
            <stop offset="100%" stopColor={vars.strong} />
          </linearGradient>
        </defs>

        {/* Track */}
        <circle
          cx={half}
          cy={half}
          r={radius}
          fill="none"
          stroke="var(--track)"
          strokeWidth={stroke}
        />

        {/* Progress Arc */}
        {!muted && safeValue > 0 && (
          <circle
            cx={half}
            cy={half}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${half} ${half})`}
            style={{
              transition:
                "stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        )}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-1">
        {center !== undefined ? (
          center
        ) : (
          <span
            className={cn(
              defaultCenterClass,
              muted ? "text-[var(--fg-subtle)]" : "text-[var(--fg)]",
            )}
          >
            {muted ? "—" : `${Math.round(safeValue)}%`}
          </span>
        )}
        {sublabel && <div className="mt-1 leading-none">{sublabel}</div>}
      </div>
    </div>
  );
};
