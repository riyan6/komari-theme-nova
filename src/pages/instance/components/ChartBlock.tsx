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
import { METRIC_CSS_VARS, type MetricColorKey } from "@/lib/koumei-tokens";
import { formatValue, labelFormatter } from "../loadChart/format";
import {
  computeAxisDomain,
  formatChartAxisTick,
  TIME_AXIS_END_MARGIN,
  xTicksForRows,
} from "../loadChart/chartDomain";
import type { ChartView } from "../loadChart/series";
import type { RenderSeries } from "../loadChart/types";

export interface SeriesVisualSpec {
  color: string;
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
  className?: string;
}

function getLatestNumericSummary(view: ChartView): string {
  for (let i = view.rows.length - 1; i >= 0; i -= 1) {
    const row = view.rows[i];
    for (const s of view.series) {
      const val = row[s.dataKey];
      if (typeof val === "number" && Number.isFinite(val)) {
        return formatValue(val, s.kind);
      }
    }
  }
  return "—";
}

const ChartBlock: React.FC<ChartBlockProps> = ({
  title,
  icon,
  accentColor,
  view,
  seriesVisuals,
  height = 160,
  isCpu,
  compactY,
  displayRangeHours,
  maxTimeTicks,
  busy,
  className,
}) => {
  const uid = useId().replace(/:/g, "");
  const xTicks = useMemo(
    () => xTicksForRows(view.rows, maxTimeTicks),
    [maxTimeTicks, view.rows],
  );
  const empty = view.rows.length === 0 || view.series.length === 0;

  const axisConfig = useMemo(
    () =>
      view.axes.map((axis) => ({
        axis,
        ...computeAxisDomain(view, axis, { isCpu, compactY }),
      })),
    [view, isCpu, compactY],
  );

  const metaByDataKey = useMemo(() => {
    const map = new Map<
      string,
      { label: string; color: string; dashed?: boolean; series: RenderSeries }
    >();
    for (const s of view.series) {
      const spec = seriesVisuals[s.metricKey];
      map.set(s.dataKey, {
        label: spec?.label ?? s.label,
        color: spec?.color ?? METRIC_CSS_VARS[accentColor].main,
        dashed: spec?.dashed,
        series: s,
      });
    }
    return map;
  }, [accentColor, seriesVisuals, view.series]);

  const latestText = getLatestNumericSummary(view);
  const accentStrong = METRIC_CSS_VARS[accentColor].strong;
  const formatTime = useMemo(
    () => labelFormatter(displayRangeHours),
    [displayRangeHours],
  );

  return (
    <section
      aria-busy={busy}
      className={`km-glass flex flex-col justify-between p-4 ${className ?? ""}`}
    >
      {/* Header */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <IconChip icon={icon} color={accentColor} size="sm" />
            <h3 className="truncate text-[15px] font-semibold text-[var(--fg)]">
              {title}
            </h3>
          </div>
          <span
            className="km-num shrink-0 text-[20px] font-bold leading-none"
            style={{ color: accentStrong }}
          >
            {latestText}
          </span>
        </div>

        {/* Single-row Legend */}
        {view.series.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {view.series.map((item) => {
              const meta = metaByDataKey.get(item.dataKey);
              const color = meta?.color ?? accentStrong;
              const label = meta?.label ?? item.label;
              const dashed = meta?.dashed;
              return (
                <span
                  key={item.stableKey}
                  className="inline-flex items-center gap-1.5 text-[12px] text-[var(--fg-muted)]"
                >
                  {dashed ? (
                    <span
                      aria-hidden="true"
                      className="inline-block h-0.5 w-3 border-t-2 border-dashed"
                      style={{ borderColor: color }}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  )}
                  <span>{label}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Area Chart */}
      <div className="relative mt-1.5 w-full" style={{ height }}>
        {empty ? (
          <div className="km-num flex h-full items-center justify-center text-[12px] text-[var(--fg-subtle)]">
            —
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={view.rows}
              margin={{ top: 8, right: TIME_AXIS_END_MARGIN, bottom: 0, left: 4 }}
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
                      <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                      <stop offset="100%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                  );
                })}
              </defs>

              <CartesianGrid
                vertical={false}
                stroke="var(--grid-line)"
                strokeDasharray="3 3"
              />

              <XAxis
                dataKey="time"
                ticks={xTicks}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                height={26}
                minTickGap={18}
                interval="preserveStartEnd"
                tickFormatter={(val: string) => formatTime(val)}
                tick={{ fill: "var(--fg-subtle)", fontSize: 13 }}
              />

              {axisConfig.map(({ axis, domain, ticks }) => (
                <YAxis
                  key={axis.id}
                  yAxisId={axis.id}
                  orientation={axis.orientation}
                  domain={domain}
                  ticks={ticks}
                  tickLine={false}
                  axisLine={false}
                  width={axis.kind === "percent" ? 40 : 54}
                  tickFormatter={(val: number) =>
                    formatChartAxisTick(val, axis.kind)
                  }
                  tick={{ fill: "var(--fg-subtle)", fontSize: 12 }}
                />
              ))}

              <Tooltip
                cursor={{
                  stroke: "var(--border-strong)",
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
                return (
                  <Area
                    key={item.stableKey}
                    type="linear"
                    dataKey={item.dataKey}
                    name={meta?.label ?? item.label}
                    yAxisId={item.yAxisId ?? "left"}
                    stroke={color}
                    strokeWidth={1.6}
                    strokeDasharray={dashed ? "5 4" : undefined}
                    fill={`url(#km-area-${uid}-${idx})`}
                    fillOpacity={dashed ? 0.5 : 1}
                    connectNulls={false}
                    isAnimationActive={false}
                    dot={false}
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
    </section>
  );
};

export default ChartBlock;
