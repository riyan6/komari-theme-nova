import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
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
  mode?: "latency" | "loss" | "loss-line";
  zeroLossColor?: string;
  minBarWidth?: number;
  height?: number;
  gap?: number;
  radius?: number;
  displayRangeHours?: number;
  className?: string;
}

function computeVisibleCount(
  containerWidth: number,
  totalBuckets: number,
  minBarWidth: number,
  gap: number,
): number {
  if (totalBuckets <= 0) return 0;
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return totalBuckets;
  }
  const fit = Math.floor((containerWidth + gap) / (minBarWidth + gap));
  return Math.max(1, Math.min(totalBuckets, fit));
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function getBucketLossPercent(bucket: SignalBucket): number {
  if (!bucket.hasData) return 0;
  if (bucket.lossPercent !== null && Number.isFinite(bucket.lossPercent)) {
    return Math.max(0, bucket.lossPercent);
  }
  return bucket.avgMs === null ? 100 : 0;
}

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
  minBarWidth,
  height = 14,
  gap = 2,
  radius = 3,
  displayRangeHours,
  className,
}) => {
  const text = useKoumeiText();
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(buckets.length);
  const lossLine = mode === "loss-line";

  const effectiveMinBarWidth =
    !lossLine &&
    typeof minBarWidth === "number" &&
    Number.isFinite(minBarWidth) &&
    minBarWidth > 0
      ? minBarWidth
      : 0;

  useLayoutEffect(() => {
    if (effectiveMinBarWidth <= 0) {
      setVisibleCount(buckets.length);
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    const update = (width: number) => {
      const nextCount = computeVisibleCount(
        width,
        buckets.length,
        effectiveMinBarWidth,
        gap,
      );
      setVisibleCount((prev) => (prev === nextCount ? prev : nextCount));
    };

    update(el.clientWidth);

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      update(entry ? entry.contentRect.width || el.clientWidth : el.clientWidth);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [buckets.length, effectiveMinBarWidth, gap]);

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

  const visibleBuckets = useMemo(() => {
    if (effectiveMinBarWidth > 0 && visibleCount < buckets.length) {
      return buckets.slice(-visibleCount);
    }
    return buckets;
  }, [buckets, effectiveMinBarWidth, visibleCount]);

  if (buckets.length === 0) return null;

  const total = visibleBuckets.length;
  const activeBucket =
    hoveredIdx !== null && hoveredIdx < total ? visibleBuckets[hoveredIdx] : null;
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

  const effectiveLossPercent = activeBucket ? getBucketLossPercent(activeBucket) : 0;

  const activeLossText =
    effectiveLossPercent === 0
      ? "0%"
      : `${effectiveLossPercent.toFixed(1).replace(/\.0$/, "")}%`;

  const hitHeight = height <= 6 ? 16 : height;
  const hoverScaleY = height <= 6 ? 1.45 : 1.2;

  return (
    <div
      ref={containerRef}
      className={cn("relative w-full select-none", className)}
      onMouseLeave={() => setHoveredIdx(null)}
    >
      <div
        className={cn(
          "grid w-full items-center",
          lossLine && "rounded-sm bg-[var(--track)]/60",
        )}
        style={{
          height: hitHeight,
          gap: lossLine ? 0 : gap,
          gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))`,
        }}
      >
        {visibleBuckets.map((bucket, idx) => {
          const isActive = hoveredIdx === idx;
          if (lossLine) {
            const hasLoss = getBucketLossPercent(bucket) > 0;
            const color = hasLoss
              ? "var(--c-danger)"
              : bucket.hasData ? zeroLossColor : "var(--signal-empty)";

            return (
              <span
                key={idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                className={cn("relative h-full", isActive && "bg-[var(--border-strong)]")}
              >
                <span
                  aria-hidden="true"
                  className={cn("absolute inset-x-0 h-[2px]", hasLoss ? "top-0" : "bottom-0")}
                  style={{ backgroundColor: color }}
                />
              </span>
            );
          }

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
          return (
            <span
              key={idx}
              onMouseEnter={() => setHoveredIdx(idx)}
              className="flex h-full w-full items-center"
            >
              <span
                className={cn(
                  "block w-full",
                  hoveredIdx !== null && "transition-[transform,opacity] duration-100",
                )}
                style={{
                  height,
                  borderRadius: `${radius}px`,
                  backgroundColor: color,
                  transform: isActive ? `scaleY(${hoverScaleY})` : undefined,
                  opacity: hoveredIdx !== null && !isActive ? 0.72 : undefined,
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
                {mode !== "latency"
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
