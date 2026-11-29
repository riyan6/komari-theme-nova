import React, { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import {
  LOSS_ALERT,
  LOSS_NOTICE,
  getLossRatioBucketColor,
  getSignalBucketColor,
} from "@/lib/koumei-tokens";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { computeMedian } from "@/lib/koumei-ping";

export interface SignalBucket {
  start: number;
  end: number;
  avgMs: number | null;
  lossPercent: number | null;
  hasData: boolean;
}

export interface SignalStripProps {
  buckets: SignalBucket[];
  p50Ms?: number | null;
  mode?: "latency" | "loss";
  zeroLossColor?: string;
  height?: number;
  gap?: number;
  radius?: number;
  displayRangeHours?: number;
  className?: string;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function formatBucketStamp(ms: number, displayRangeHours?: number): string {
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return "";
  const hh = pad2(date.getHours());
  const mm = pad2(date.getMinutes());
  if (!displayRangeHours || displayRangeHours < 24) {
    return `${hh}:${mm}`;
  }
  return `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${hh}:${mm}`;
}

export const SignalStrip: React.FC<SignalStripProps> = ({
  buckets,
  p50Ms,
  mode = "latency",
  zeroLossColor = "var(--signal-zero-loss)",
  height = 14,
  gap = 2,
  radius = 3,
  displayRangeHours,
  className,
}) => {
  const text = useKoumeiText();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const effectiveP50 = useMemo(() => {
    if (typeof p50Ms === "number" && Number.isFinite(p50Ms) && p50Ms > 0) {
      return p50Ms;
    }
    const validAvgs = buckets
      .filter(
        (b) =>
          b.hasData &&
          !(b.lossPercent !== null && b.lossPercent > 0) &&
          typeof b.avgMs === "number" &&
          Number.isFinite(b.avgMs),
      )
      .map((b) => b.avgMs as number);
    return computeMedian(validAvgs);
  }, [buckets, p50Ms]);

  if (buckets.length === 0) return null;

  const activeBucket = hoveredIdx !== null ? buckets[hoveredIdx] : null;
  const total = buckets.length;
  const anchorRight = hoveredIdx !== null && hoveredIdx > total * 0.65;
  const anchorLeft = hoveredIdx !== null && hoveredIdx < total * 0.35;

  const activeHasLoss = Boolean(
    activeBucket &&
      activeBucket.hasData &&
      ((activeBucket.lossPercent !== null && activeBucket.lossPercent > 0) ||
        activeBucket.avgMs === null),
  );
  const activeRatio =
    activeBucket &&
    activeBucket.hasData &&
    activeBucket.avgMs !== null &&
    effectiveP50 !== null &&
    effectiveP50 > 0
      ? activeBucket.avgMs / effectiveP50
      : null;

  const effectiveLossPercent =
    activeBucket && activeBucket.hasData
      ? activeBucket.lossPercent !== null &&
        Number.isFinite(activeBucket.lossPercent)
        ? Math.max(0, activeBucket.lossPercent)
        : activeBucket.avgMs === null
          ? 100
          : 0
      : 0;

  const activeLossText =
    effectiveLossPercent === 0
      ? "0%"
      : `${effectiveLossPercent.toFixed(1).replace(/\.0$/, "")}%`;

  const hitHeight = height <= 6 ? 16 : height;
  const hoverScaleY = height <= 6 ? 1.45 : 1.2;

  return (
    <div
      className={cn("relative w-full select-none", className)}
      onMouseLeave={() => setHoveredIdx(null)}
    >
      <div
        className="grid w-full items-center"
        style={{
          height: hitHeight,
          gap: `${gap}px`,
          gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))`,
        }}
      >
        {buckets.map((bucket, idx) => {
          const color =
            mode === "loss"
              ? getLossRatioBucketColor(
                  bucket.lossPercent,
                  bucket.hasData,
                  zeroLossColor,
                  bucket.avgMs,
                )
              : getSignalBucketColor(
                  bucket.avgMs,
                  bucket.lossPercent,
                  bucket.hasData,
                  effectiveP50,
                );
          const isActive = hoveredIdx === idx;
          return (
            <span
              key={idx}
              onMouseEnter={() => setHoveredIdx(idx)}
              className="flex h-full w-full items-center"
            >
              <span
                className="block w-full transition-[transform,opacity] duration-100"
                style={{
                  height,
                  borderRadius: `${radius}px`,
                  backgroundColor: color,
                  transform: isActive ? `scaleY(${hoverScaleY})` : undefined,
                  opacity: hoveredIdx !== null && !isActive ? 0.72 : 1,
                }}
              />
            </span>
          );
        })}
      </div>

      {activeBucket && hoveredIdx !== null && (
        <div
          className={cn(
            "pointer-events-none absolute bottom-full z-40 mb-1.5 min-w-[164px] whitespace-nowrap rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-glass-strong)] px-2.5 py-2 text-[11px] backdrop-blur-md shadow-[var(--shadow-card)]",
            anchorLeft
              ? "left-0"
              : anchorRight
                ? "right-0"
                : "-translate-x-1/2",
          )}
          style={
            !anchorLeft && !anchorRight
              ? { left: `${((hoveredIdx + 0.5) / total) * 100}%` }
              : undefined
          }
        >
          <div className="mb-1 flex items-center justify-between gap-2 border-b border-[var(--border)] pb-1 text-[10px] font-medium text-[var(--fg-muted)]">
            <span>
              {formatBucketStamp(activeBucket.start, displayRangeHours)} –{" "}
              {formatBucketStamp(activeBucket.end, displayRangeHours)}
            </span>
            {activeBucket.hasData && (
              <span
                className="font-semibold"
                style={{
                  color: !activeHasLoss
                    ? "var(--c-ok-600)"
                    : effectiveLossPercent >= LOSS_ALERT
                      ? "var(--c-danger-600)"
                      : effectiveLossPercent >= LOSS_NOTICE
                        ? "var(--c-warn-600)"
                        : "var(--c-traffic-600)",
                }}
              >
                {mode === "loss"
                  ? `${text.bucketLoss} ${activeLossText}`
                  : activeHasLoss
                    ? `${text.bucketHasLoss} ${activeLossText}`
                    : text.bucketNoLoss}
              </span>
            )}
          </div>

          {!activeBucket.hasData ? (
            <div className="text-[var(--fg-subtle)]">{text.noData}</div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--fg-muted)]">
                {text.bucketLatency}{" "}
                <strong className="km-num text-[var(--fg)]">
                  {activeBucket.avgMs !== null
                    ? `${Math.round(activeBucket.avgMs)} ms`
                    : "—"}
                </strong>
              </span>
              {mode === "latency" && activeRatio !== null && (
                <span className="text-[var(--fg-muted)]">
                  {text.baselineRatio}{" "}
                  <strong className="km-num text-[var(--fg)]">
                    {activeRatio.toFixed(2)}×
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
