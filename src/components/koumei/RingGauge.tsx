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
  secondaryValue?: number;
  secondaryColor?: MetricColorKey;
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
  secondaryValue,
  secondaryColor = "danger",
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
  const secondarySafe =
    secondaryValue !== undefined && Number.isFinite(secondaryValue)
      ? Math.min(100, Math.max(0, secondaryValue))
      : 0;
  const hasSecondary = !muted && secondarySafe > 0;

  const resolvedKey = resolveThresholdColor(
    safeValue,
    color,
    disableThresholds || muted,
  );
  const vars = METRIC_CSS_VARS[resolvedKey];
  const secondaryVars = METRIC_CSS_VARS[secondaryColor];

  const half = size / 2;
  const radius = Math.max(4, half - stroke / 2);
  const circumference = 2 * Math.PI * radius;

  const displayPercent = Math.round(safeValue);
  const showSingleArc = !muted && !hasSecondary && displayPercent > 0;
  const visualValue = showSingleArc ? Math.max(safeValue, 2) : 0;
  const dashOffset = showSingleArc
    ? circumference * (1 - visualValue / 100)
    : circumference;

  const gapPx = Math.min(3, stroke * 0.4);
  const rawSecLen = circumference * (secondarySafe / 100);
  const secLen =
    hasSecondary && safeValue > 0
      ? Math.min(
          circumference - gapPx * 2,
          Math.max(Math.max(4, stroke * 0.75), rawSecLen - gapPx),
        )
      : hasSecondary
        ? circumference
        : 0;
  const priLen =
    hasSecondary && safeValue > 0
      ? Math.max(0, circumference - secLen - gapPx * 2)
      : 0;
  const priStartDeg = -90 + (gapPx / 2 / circumference) * 360;
  const secStartDeg =
    safeValue > 0
      ? -90 + ((priLen + gapPx * 1.5) / circumference) * 360
      : -90;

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

        {/* Dual-Segment Ring (e.g. online + offline split) */}
        {hasSecondary ? (
          <>
            {safeValue > 0 && priLen > 0 && (
              <circle
                cx={half}
                cy={half}
                r={radius}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth={stroke}
                strokeLinecap="butt"
                strokeDasharray={`${priLen} ${circumference}`}
                transform={`rotate(${priStartDeg} ${half} ${half})`}
                style={{
                  transition:
                    "stroke-dasharray 500ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              />
            )}
            <circle
              cx={half}
              cy={half}
              r={radius}
              fill="none"
              stroke={secondaryVars.main}
              strokeWidth={stroke}
              strokeLinecap="butt"
              strokeDasharray={`${secLen} ${circumference}`}
              transform={`rotate(${secStartDeg} ${half} ${half})`}
              style={{
                transition:
                  "stroke-dasharray 500ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          </>
        ) : (
          /* Single Progress Arc (hidden when rounded display is 0%) */
          showSingleArc && (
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
          )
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
            {muted ? "—" : `${displayPercent}%`}
          </span>
        )}
        {sublabel && <div className="mt-1 leading-none">{sublabel}</div>}
      </div>
    </div>
  );
};
