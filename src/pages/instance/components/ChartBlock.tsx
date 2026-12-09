import React, { useId, useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { IconChip, RechartsGlassTooltip } from "@/components/koumei";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { METRIC_CSS_VARS, type MetricColorKey } from "@/lib/koumei-tokens";
import { formatValue, labelFormatter } from "../loadChart/format";
import {
  computeAxisDomain,
  formatChartAxisTick,
  xTicksForRows,
} from "../loadChart/chartDomain";
import type { ChartView } from "../loadChart/series";
import type { MetricKind, RenderSeries } from "../loadChart/types";

export interface SeriesVisualSpec {
  color: string;
  textColor?: string;
  dashed?: boolean;
  label?: string;
}

export interface ChartBlockProps {
  title: string;
  icon: React.ReactNode;
  accentColor: MetricColorKey;
  view: ChartView;
  seriesVisuals: Record<string, SeriesVisualSpec>;
  height?: number;
  isCpu?: boolean;
  compactY?: boolean;
  displayRangeHours?: number;
  maxTimeTicks: number;
  busy?: boolean;
  embedded?: boolean;
  className?: string;
}

interface SeriesStat {
  latest: number | null;
  avg: number | null;
  max: number | null;
  lastIndex: number;
}

interface CustomXAxisTickProps {
  x?: number;
  y?: number;
  index?: number;
  visibleTicksCount?: number;
  payload?: { value?: string | number };
  formatTime: (val: unknown) => string;
}

const ChartXAxisTick: React.FC<CustomXAxisTickProps> = ({
  x = 0,
  y = 0,
  index = 0,
  visibleTicksCount = 1,
  payload,
  formatTime,
}) => {
  const anchor =
    visibleTicksCount <= 1
      ? "middle"
      : index === 0
        ? "start"
        : index === visibleTicksCount - 1
          ? "end"
          : "middle";

  return (
    <text
      x={x}
      y={y + 12}
      textAnchor={anchor}
      fill="var(--fg-subtle)"
      fontSize={12}
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      {formatTime(payload?.value)}
    </text>
  );
};

function resolveYAxisWidth(kind: MetricKind, ticks: number[]): number {
  if (kind === "percent") return 38;
  if (kind === "count") {
    const top = ticks[ticks.length - 1] ?? 0;
    return top >= 1000 ? 44 : 34;
  }
  if (kind === "bytes" || kind === "bytesPerSecond") return 58;
  return 44;
}

const ChartBlock: React.FC<ChartBlockProps> = ({
  title,
  icon,
  accentColor,
  view,
  seriesVisuals,
  height = 176,
  isCpu,
  compactY,
  displayRangeHours,
  maxTimeTicks,
  busy,
  embedded = false,
  className,
}) => {
  const uid = useId().replace(/:/g, "");
  const text = useKoumeiText();

  const xTicks = useMemo(
    () => xTicksForRows(view.rows, maxTimeTicks),
    [maxTimeTicks, view.rows],
  );
  const empty = view.rows.length === 0 || view.series.length === 0;

  const axisConfig = useMemo(
    () =>
      view.axes.map((axis) => {
        const computed = computeAxisDomain(view, axis, {
          isCpu,
          compactY,
        });
        return {
          axis,
          ...computed,
          width: resolveYAxisWidth(axis.kind, computed.ticks),
        };
      }),
    [view, isCpu, compactY],
  );
  const hasRightAxis = axisConfig.some(({ axis }) => axis.orientation === "right");

  const metaByDataKey = useMemo(() => {
    const map = new Map<
      string,
      {
        label: string;
        color: string;
        textColor: string;
        dashed?: boolean;
        series: RenderSeries;
      }
    >();
    for (const s of view.series) {
      const spec = seriesVisuals[s.metricKey];
      const color = spec?.color ?? METRIC_CSS_VARS[accentColor].main;
      map.set(s.dataKey, {
        label: spec?.label ?? s.label,
        color,
        textColor: spec?.textColor ?? color,
        dashed: spec?.dashed,
        series: s,
      });
    }
    return map;
  }, [accentColor, seriesVisuals, view.series]);

  const seriesStats = useMemo(() => {
    const map = new Map<string, SeriesStat>();
    for (const s of view.series) {
      let sum = 0;
      let count = 0;
      let max: number | null = null;
      let latest: number | null = null;
      let lastIndex = -1;

      view.rows.forEach((row, idx) => {
        const val = row[s.dataKey];
        if (typeof val === "number" && Number.isFinite(val)) {
          sum += val;
          count += 1;
          max = max === null ? val : Math.max(max, val);
          latest = val;
          lastIndex = idx;
        }
      });

      map.set(s.stableKey, {
        latest,
        avg: count > 0 ? sum / count : null,
        max,
        lastIndex,
      });
    }
    return map;
  }, [view.rows, view.series]);

  const leftSeries =
    view.series.find((s) => (s.yAxisId ?? "left") === "left") ?? view.series[0];
  const rightSeries = view.series.find((s) => s.yAxisId === "right");

  const getSeriesSummary = (series: RenderSeries | undefined) => {
    if (!series) return null;
    const stats = seriesStats.get(series.stableKey);
    const meta = metaByDataKey.get(series.dataKey);
    return {
      label: meta?.label ?? series.label,
      textColor: meta?.textColor ?? METRIC_CSS_VARS[accentColor].strong,
      latest:
        stats && stats.latest !== null
          ? formatValue(stats.latest, series.kind)
          : "—",
      avg:
        stats && stats.avg !== null
          ? formatValue(stats.avg, series.kind)
          : null,
      peak:
        stats && stats.max !== null
          ? formatValue(stats.max, series.kind)
          : null,
    };
  };

  const leftSummary = getSeriesSummary(leftSeries);
  const rightSummary = getSeriesSummary(rightSeries);
  const isDualAxis = Boolean(leftSummary && rightSummary);
  const latestText = leftSummary?.latest ?? "—";
  const avgText = leftSummary?.avg ?? null;
  const peakText = leftSummary?.peak ?? null;

  const accentStrong = METRIC_CSS_VARS[accentColor].strong;
  const formatTime = useMemo(
    () => labelFormatter(displayRangeHours),
    [displayRangeHours],
  );

  return (
    <section
      aria-busy={busy}
      className={`flex min-w-0 flex-col justify-between ${
        embedded ? "p-4 md:p-5 lg:p-6" : "km-glass p-4"
      } ${className ?? ""}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <IconChip icon={icon} color={accentColor} size="sm" />
          <h3 className="truncate text-[15px] font-semibold text-[var(--fg)]">
            {title}
          </h3>
        </div>
        {isDualAxis && leftSummary && rightSummary ? (
          <div className="km-display-num flex shrink-0 items-baseline gap-1.5 text-[20px] font-bold leading-none">
            <span style={{ color: leftSummary.textColor }}>
              {leftSummary.latest}
            </span>
            <span className="text-[14px] font-medium text-[var(--fg-subtle)]">
              /
            </span>
            <span style={{ color: rightSummary.textColor }}>
              {rightSummary.latest}
            </span>
          </div>
        ) : (
          <span
            className="km-display-num shrink-0 text-[20px] font-bold leading-none"
            style={{ color: accentStrong }}
          >
            {latestText}
          </span>
        )}
      </div>

      {/* Area Chart */}
      <div className="relative mt-2.5 w-full" style={{ height }}>
        {empty ? (
          <div className="km-num flex h-full items-center justify-center text-[12px] text-[var(--fg-subtle)]">
            —
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={view.rows}
              margin={{ top: 8, right: hasRightAxis ? 0 : 8, bottom: 0, left: 0 }}
            >
              <defs>
                {view.series.map((item, idx) => {
                  const meta = metaByDataKey.get(item.dataKey);
                  const color = meta?.color ?? accentStrong;
                  return (
                    <linearGradient
                      key={item.dataKey}
                      id={`km-area-${uid}-${idx}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor={color} stopOpacity={0.24} />
                      <stop offset="65%" stopColor={color} stopOpacity={0.06} />
                      <stop offset="100%" stopColor={color} stopOpacity={0.01} />
                    </linearGradient>
                  );
                })}
              </defs>

              <CartesianGrid
                vertical={false}
                stroke="var(--grid-line)"
                strokeOpacity={0.95}
              />

              <XAxis
                dataKey="time"
                ticks={xTicks}
                tickLine={false}
                axisLine={false}
                height={24}
                minTickGap={16}
                interval="preserveStartEnd"
                tick={(tickProps: Omit<CustomXAxisTickProps, "formatTime">) => (
                  <ChartXAxisTick
                    x={tickProps.x}
                    y={tickProps.y}
                    index={tickProps.index}
                    visibleTicksCount={tickProps.visibleTicksCount}
                    payload={tickProps.payload}
                    formatTime={formatTime}
                  />
                )}
              />

              {axisConfig.map(({ axis, domain, ticks, width }) => (
                <YAxis
                  key={axis.id}
                  yAxisId={axis.id}
                  orientation={axis.orientation}
                  domain={domain}
                  ticks={ticks}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  interval={0}
                  width={width}
                  tickFormatter={(val: number) =>
                    formatChartAxisTick(val, axis.kind)
                  }
                  tick={{ fill: "var(--fg-subtle)", fontSize: 12 }}
                />
              ))}

              <Tooltip
                cursor={{
                  stroke: "var(--accent)",
                  strokeOpacity: 0.45,
                  strokeWidth: 1,
                  strokeDasharray: "3 3",
                }}
                content={(props) => (
                  <RechartsGlassTooltip
                    active={props.active}
                    payload={props.payload as never}
                    label={props.label}
                    formatTitle={(lbl) => formatTime(lbl)}
                    resolveMeta={(dk) => metaByDataKey.get(dk)}
                    formatValue={(val, dk) => {
                      const entry = metaByDataKey.get(dk);
                      return entry ? formatValue(val, entry.series.kind) : "—";
                    }}
                  />
                )}
              />

              {view.series.map((item, idx) => {
                const meta = metaByDataKey.get(item.dataKey);
                const color = meta?.color ?? accentStrong;
                const dashed = meta?.dashed;
                const lastIdx = seriesStats.get(item.stableKey)?.lastIndex ?? -1;

                return (
                  <Area
                    key={item.stableKey}
                    type="linear"
                    dataKey={item.dataKey}
                    name={meta?.label ?? item.label}
                    yAxisId={item.yAxisId ?? "left"}
                    stroke={color}
                    strokeWidth={dashed ? 1.75 : 2}
                    strokeDasharray={dashed ? "4 4" : undefined}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill={`url(#km-area-${uid}-${idx})`}
                    fillOpacity={dashed ? 0.35 : 1}
                    connectNulls={false}
                    isAnimationActive={false}
                    dot={(dotProps: {
                      cx?: number;
                      cy?: number;
                      index?: number;
                    }) => {
                      const { cx, cy, index } = dotProps;
                      if (
                        index !== lastIdx ||
                        typeof cx !== "number" ||
                        typeof cy !== "number" ||
                        !Number.isFinite(cx) ||
                        !Number.isFinite(cy)
                      ) {
                        return <g key={`dot-empty-${item.dataKey}-${index ?? 0}`} />;
                      }
                      return (
                        <g key={`dot-live-${item.dataKey}-${index}`}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={5}
                            fill={color}
                            fillOpacity={0.22}
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r={2.5}
                            fill={color}
                            stroke="var(--surface-solid)"
                            strokeWidth={1.5}
                          />
                        </g>
                      );
                    }}
                    activeDot={{
                      r: 4,
                      fill: color,
                      stroke: "var(--surface-solid)",
                      strokeWidth: 2,
                    }}
                  />
                );
              })}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Compact Avg / Peak Footer */}
      {isDualAxis && leftSummary && rightSummary ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-0.5 text-[12px] text-[var(--fg-subtle)]">
          <span className="km-num truncate">
            {leftSummary.label} {text.latencyAvg}{" "}
            <strong className="font-semibold text-[var(--fg-muted)]">
              {leftSummary.avg ?? "—"}
            </strong>{" "}
            · {text.peak}{" "}
            <strong className="font-semibold text-[var(--fg-muted)]">
              {leftSummary.peak ?? "—"}
            </strong>
          </span>
          <span className="km-num shrink-0">
            {rightSummary.label} {text.latencyAvg}{" "}
            <strong className="font-semibold text-[var(--fg-muted)]">
              {rightSummary.avg ?? "—"}
            </strong>{" "}
            · {text.peak}{" "}
            <strong className="font-semibold text-[var(--fg-muted)]">
              {rightSummary.peak ?? "—"}
            </strong>
          </span>
        </div>
      ) : (
        <div className="mt-2 flex items-center justify-between gap-3 px-0.5 text-[12px] text-[var(--fg-subtle)]">
          <span className="km-num truncate">
            {text.latencyAvg}{" "}
            <strong className="font-semibold text-[var(--fg-muted)]">
              {avgText ?? "—"}
            </strong>
          </span>
          <span className="km-num shrink-0">
            {text.peak}{" "}
            <strong className="font-semibold text-[var(--fg-muted)]">
              {peakText ?? "—"}
            </strong>
          </span>
        </div>
      )}
    </section>
  );
};

export default ChartBlock;
