import React, { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { METRIC_CSS_VARS, type MetricColorKey } from "@/lib/koumei-tokens";

interface Point {
  x: number;
  y: number;
}

function buildSmoothCurve(
  values: number[],
  width: number,
  height: number,
  maxOverride?: number,
): { linePath: string; areaPath: string; coords: Point[]; maxVal: number } {
  const safe = values.length === 0 ? [0, 0] : values.length === 1 ? [values[0], values[0]] : values;
  const rawMax = Math.max(0, ...safe);
  const maxVal = maxOverride !== undefined ? Math.max(1e-6, maxOverride) : Math.max(1e-6, rawMax * 1.12);
  const padTop = 3;
  const padBottom = 2;
  const usableHeight = Math.max(4, height - padTop - padBottom);

  const coords: Point[] = safe.map((val, idx) => {
    const x = (idx / Math.max(1, safe.length - 1)) * width;
    const ratio = rawMax <= 0 && maxOverride === undefined ? 0 : Math.min(1, Math.max(0, val / maxVal));
    const y = padTop + (1 - ratio) * usableHeight;
    return { x, y };
  });

  if (coords.length < 2) {
    return { linePath: "", areaPath: "", coords, maxVal };
  }

  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.min(height - padBottom, Math.max(padTop, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.min(height - padBottom, Math.max(padTop, p2.y - (p3.y - p1.y) / 6));

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath = `${d} L ${last.x.toFixed(2)} ${height} L ${first.x.toFixed(2)} ${height} Z`;
  return { linePath: d, areaPath, coords, maxVal };
}

export interface AreaMiniProps {
  data: Array<{ time?: number; value: number }>;
  color?: MetricColorKey;
  customColor?: string;
  areaOpacity?: number;
  height?: number;
  formatValue?: (value: number) => string;
  className?: string;
}

export const AreaMini: React.FC<AreaMiniProps> = ({
  data,
  color = "cpu",
  customColor,
  areaOpacity = 0.11,
  height = 38,
  formatValue = (v) => String(Math.round(v)),
  className,
}) => {
  const uid = useId().replace(/:/g, "");
  const gradId = `km-mini-area-${uid}`;
  const strokeColor = customColor ?? METRIC_CSS_VARS[color].main;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const svgWidth = 220;
  const safeValues = useMemo(
    () => data.map((d) => (Number.isFinite(d.value) ? Math.max(0, d.value) : 0)),
    [data],
  );
  const { linePath, areaPath, coords } = useMemo(
    () => buildSmoothCurve(safeValues, svgWidth, height),
    [safeValues, height],
  );

  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    if (safeValues.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const idx = Math.round(relX * Math.max(0, safeValues.length - 1));
    setHoverIdx(idx);
  };

  const activePoint =
    hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : null;
  const activeValue =
    hoverIdx !== null && safeValues[hoverIdx] !== undefined
      ? safeValues[hoverIdx]
      : null;

  return (
    <div className={cn("relative w-full select-none", className)} style={{ height }}>
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${svgWidth} ${height}`}
        preserveAspectRatio="none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        className="block overflow-visible cursor-crosshair"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={strokeColor} stopOpacity={areaOpacity} />
            <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
          </linearGradient>
        </defs>

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {activePoint && (
          <line
            x1={activePoint.x}
            y1={0}
            x2={activePoint.x}
            y2={height}
            stroke={strokeColor}
            strokeOpacity={0.4}
            strokeWidth={1}
            strokeDasharray="2 2"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {activePoint && activeValue !== null && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white dark:border-slate-900"
            style={{
              left: `${(activePoint.x / svgWidth) * 100}%`,
              top: activePoint.y,
              backgroundColor: strokeColor,
            }}
          />
          <div
            className="km-num pointer-events-none absolute -top-7 z-20 -translate-x-1/2 whitespace-nowrap rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface-solid)] px-2 py-0.5 text-[11px] text-[var(--fg)] shadow-[var(--shadow-pill)]"
            style={{
              left: `${Math.min(88, Math.max(12, (activePoint.x / svgWidth) * 100))}%`,
            }}
          >
            {formatValue(activeValue)}
          </div>
        </>
      )}
    </div>
  );
};

export interface DualSparklineProps {
  down: number[];
  up: number[];
  width?: number;
  height?: number;
  responsive?: boolean;
  muted?: boolean;
  formatValue?: (value: number) => string;
  className?: string;
}

export const DualSparkline: React.FC<DualSparklineProps> = ({
  down,
  up,
  width = 80,
  height = 24,
  responsive = false,
  muted = false,
  formatValue = (v) => String(Math.round(v)),
  className,
}) => {
  const uid = useId().replace(/:/g, "");
  const downGradId = `km-dual-down-${uid}`;
  const upGradId = `km-dual-up-${uid}`;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const svgWidth = responsive ? 120 : width;

  const safeDown = useMemo(
    () => (down.length > 0 ? down.map((v) => Math.max(0, v)) : [0, 0]),
    [down],
  );
  const safeUp = useMemo(
    () => (up.length > 0 ? up.map((v) => Math.max(0, v)) : [0, 0]),
    [up],
  );
  const sharedMax = useMemo(
    () => Math.max(1e-6, ...safeDown, ...safeUp) * 1.12,
    [safeDown, safeUp],
  );

  const downCurve = useMemo(
    () => buildSmoothCurve(safeDown, svgWidth, height, sharedMax),
    [safeDown, svgWidth, height, sharedMax],
  );
  const upCurve = useMemo(
    () => buildSmoothCurve(safeUp, svgWidth, height, sharedMax),
    [safeUp, svgWidth, height, sharedMax],
  );

  const count = Math.max(safeDown.length, safeUp.length);
  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    if (count <= 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    setHoverIdx(Math.round(relX * Math.max(0, count - 1)));
  };

  const downStroke = muted ? "var(--fg-subtle)" : "var(--c-down)";
  const upStroke = muted ? "var(--fg-muted)" : "var(--c-up)";
  const activeDown =
    hoverIdx !== null ? safeDown[Math.min(hoverIdx, safeDown.length - 1)] : null;
  const activeUp =
    hoverIdx !== null ? safeUp[Math.min(hoverIdx, safeUp.length - 1)] : null;
  const activeCoord =
    hoverIdx !== null
      ? downCurve.coords[Math.min(hoverIdx, downCurve.coords.length - 1)]
      : null;

  return (
    <div
      className={cn(
        "relative flex items-center select-none",
        responsive ? "w-full min-w-0" : "inline-flex shrink-0",
        className,
      )}
      style={responsive ? { height } : { width, height }}
    >
      <svg
        width={responsive ? "100%" : width}
        height={height}
        viewBox={`0 0 ${svgWidth} ${height}`}
        preserveAspectRatio={responsive ? "none" : "xMidYMid meet"}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        className="block overflow-visible cursor-crosshair"
      >
        <defs>
          <linearGradient id={downGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={downStroke} stopOpacity={0.10} />
            <stop offset="100%" stopColor={downStroke} stopOpacity={0} />
          </linearGradient>
          <linearGradient id={upGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={upStroke} stopOpacity={0.08} />
            <stop offset="100%" stopColor={upStroke} stopOpacity={0} />
          </linearGradient>
        </defs>

        {!muted && <path d={downCurve.areaPath} fill={`url(#${downGradId})`} />}
        {!muted && <path d={upCurve.areaPath} fill={`url(#${upGradId})`} />}
        <path
          d={downCurve.linePath}
          fill="none"
          stroke={downStroke}
          strokeWidth={1.25}
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={upCurve.linePath}
          fill="none"
          stroke={upStroke}
          strokeWidth={1.25}
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {activeCoord && (
          <line
            x1={activeCoord.x}
            y1={0}
            x2={activeCoord.x}
            y2={height}
            stroke="var(--border-strong)"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            strokeDasharray="2 2"
          />
        )}
      </svg>

      {hoverIdx !== null && activeDown !== null && activeUp !== null && !muted && (
        <div className="pointer-events-none absolute -top-8 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface-solid)] px-2 py-0.5 text-[10px] shadow-[var(--shadow-pill)]">
          <span className="km-num text-[var(--c-down-600)]">↓ {formatValue(activeDown)}</span>
          <span className="km-num text-[var(--c-up-600)]">↑ {formatValue(activeUp)}</span>
        </div>
      )}
    </div>
  );
};
