import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity } from "lucide-react";
import {
  LossBadge,
  RechartsGlassTooltip,
  SignalStrip,
} from "@/components/koumei";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { extractPingSeriesTargets } from "@/lib/koumei-ping";
import { assignPingSeriesColors } from "@/lib/koumei-tokens";
import type { MetricSeries, PingMetricStat } from "@/types/metrics";
import {
  computeAxisDomain,
  formatChartAxisTick,
  TIME_AXIS_END_MARGIN,
  xTicksForRows,
} from "../loadChart/chartDomain";
import { formatValue, labelFormatter } from "../loadChart/format";
import type { ChartView } from "../loadChart/series";

export interface PingSectionProps {
  timeControl: React.ReactNode;
  view: ChartView;
  metricSeries: MetricSeries[];
  ewmaEnabled: boolean;
  onToggleEwma: () => void;
  displayRangeHours: number;
  maxTimeTicks: number;
  pingStatsMap?: ReadonlyMap<string, PingMetricStat>;
  uuid?: string;
  busy?: boolean;
}

const TARGET_COLUMNS =
  "grid-cols-[minmax(0,1fr)_4.5rem_4rem_4.5rem] md:grid-cols-[8rem_minmax(0,1fr)_repeat(5,5.25rem)] lg:grid-cols-[9rem_minmax(0,1fr)_repeat(6,6rem)]";

export const PingSection: React.FC<PingSectionProps> = ({
  timeControl,
  view,
  metricSeries,
  ewmaEnabled,
  onToggleEwma,
  displayRangeHours,
  maxTimeTicks,
  pingStatsMap,
  uuid,
  busy,
}) => {
  const text = useKoumeiText();
  const [hiddenKeys, setHiddenKeys] = useState<Set<string>>(() => new Set());
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const computedTargets = useMemo(() => {
    const rawTargets = extractPingSeriesTargets(
      metricSeries,
      48,
      pingStatsMap,
      uuid,
    );
    const byTagKey = new Map(rawTargets.map((item) => [item.tagKey, item]));
    const assignedColors = assignPingSeriesColors(
      view.series.map((series) => series.label),
    );

    return view.series.map((series, index) => {
      const stableMatch =
        rawTargets.find((target) =>
          series.tags?.task_id
            ? target.taskId === series.tags.task_id
            : false,
        ) ?? byTagKey.get("");

      const color = assignedColors[index] ?? "#3B82F6";
      return {
        series,
        index,
        color,
        minMs: stableMatch?.minMs ?? null,
        avgMs: stableMatch?.avgMs ?? null,
        maxMs: stableMatch?.maxMs ?? null,
        p50Ms: stableMatch?.p50Ms ?? null,
        jitterMs: stableMatch?.jitterMs ?? null,
        lossPercent: stableMatch?.lossPercent ?? null,
        latestMs: stableMatch?.latestMs ?? null,
        buckets: stableMatch?.buckets ?? [],
      };
    });
  }, [metricSeries, pingStatsMap, uuid, view.series]);

  const visibleKeySet = useMemo(() => {
    const set = new Set<string>();
    for (const target of computedTargets) {
      if (!hiddenKeys.has(target.series.stableKey)) {
        set.add(target.series.stableKey);
      }
    }
    return set;
  }, [computedTargets, hiddenKeys]);

  const activeHoverKey =
    hoveredKey !== null && visibleKeySet.has(hoveredKey) ? hoveredKey : null;

  const xTicks = useMemo(
    () => xTicksForRows(view.rows, maxTimeTicks),
    [maxTimeTicks, view.rows],
  );
  const axisConfig = useMemo(
    () =>
      view.axes.map((axis) => ({
        axis,
        ...computeAxisDomain(view, axis, { visibleKeys: visibleKeySet }),
      })),
    [view, visibleKeySet],
  );

  const metaByDataKey = useMemo(() => {
    const map = new Map<string, { label: string; color: string }>();
    for (const target of computedTargets) {
      map.set(target.series.dataKey, {
        label: target.series.label,
        color: target.color,
      });
    }
    return map;
  }, [computedTargets]);

  const formatTime = useMemo(
    () => labelFormatter(displayRangeHours),
    [displayRangeHours],
  );

  const toggleTarget = (stableKey: string) => {
    setHiddenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(stableKey)) next.delete(stableKey);
      else next.add(stableKey);
      return next;
    });
  };

  return (
    <section id="ping">
      <div className="mb-2 flex flex-wrap items-start gap-x-1.5 gap-y-2 sm:gap-x-3">
        <div className="min-w-0 max-w-full grow">{timeControl}</div>
        <div className="ml-auto flex min-h-10 items-center text-[13px]">
          <button
            type="button"
            aria-pressed={ewmaEnabled}
            onClick={onToggleEwma}
            className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[12px] border px-2.5 font-medium transition-colors ${
              ewmaEnabled
                ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                : "border-[var(--border)] bg-[var(--surface-glass)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            }`}
          >
            <Activity size={13} aria-hidden="true" />
            <span>{text.smoothPeaks}</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {computedTargets.length === 0 ? (
        <div
          aria-busy={busy}
          className={`km-glass flex min-h-[176px] items-center justify-center p-4 text-[13px] text-[var(--fg-muted)] transition-opacity ${
            busy ? "opacity-60" : "opacity-100"
          }`}
        >
          {text.noPingData}
        </div>
      ) : (
        <>
          <div className="km-glass p-3 sm:p-4" aria-busy={busy}>
            <div className="h-72 w-full md:h-[320px]">
              {view.rows.length === 0 ? (
                <div className="km-num flex h-full items-center justify-center text-[12px] text-[var(--fg-subtle)]">
                  —
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={view.rows}
                    margin={{ top: 10, right: TIME_AXIS_END_MARGIN, bottom: 2, left: 4 }}
                  >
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
                        width={54}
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
                          formatValue={(val) =>
                            formatValue(val, "milliseconds")
                          }
                        />
                      )}
                    />

                    {computedTargets.map((target) => {
                      if (!visibleKeySet.has(target.series.stableKey)) {
                        return null;
                      }
                      const isRowHovered =
                        activeHoverKey === target.series.stableKey;
                      const isDimmed = activeHoverKey !== null && !isRowHovered;

                      return (
                        <Line
                          key={target.series.stableKey}
                          type="linear"
                          dataKey={target.series.dataKey}
                          name={target.series.label}
                          yAxisId={target.series.yAxisId ?? "left"}
                          stroke={target.color}
                          strokeWidth={isRowHovered ? 2.4 : 1.6}
                          strokeOpacity={isDimmed ? 0.25 : 1}
                          connectNulls={false}
                          dot={false}
                          activeDot={{
                            r: 4,
                            fill: target.color,
                            stroke: "var(--surface-solid)",
                            strokeWidth: 2,
                          }}
                          isAnimationActive={false}
                        />
                      );
                    })}
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="km-glass mt-3 overflow-hidden rounded-[20px] md:mt-4">
            <div className="flex flex-wrap items-center justify-between gap-x-2 px-4 pt-3.5 pb-1.5 text-[13px] text-[var(--fg-muted)] sm:px-5 md:hidden">
              <span>{text.lossDistribution}</span>
              <span>{text.recentRangeLabel(displayRangeHours)}</span>
            </div>
            <div
              className={`grid ${TARGET_COLUMNS} items-center gap-x-2.5 border-b border-[var(--border)] px-4 pt-1.5 pb-2.5 text-[13px] font-medium text-[var(--fg-muted)] sm:px-5 md:py-3`}
            >
              <span>{text.targetHeader}</span>
              <span className="hidden truncate md:block">
                {text.lossDistribution} ·{" "}
                {text.recentRangeLabel(displayRangeHours)}
              </span>
              <span className="hidden text-right md:block">
                {text.latencyMin}
              </span>
              <span className="text-right max-md:col-start-4 max-md:row-start-1">
                {text.latencyAvg}
              </span>
              <span className="hidden text-right md:block">
                {text.latencyMax}
              </span>
              <span className="hidden text-right lg:block">
                {text.latencyJitter}
              </span>
              <span className="text-right max-md:col-start-3 max-md:row-start-1">
                {text.latencyLoss}
              </span>
              <span className="text-right max-md:col-start-2 max-md:row-start-1">
                {text.latencyLatest}
              </span>
            </div>

            {computedTargets.map((target) => {
              const isVisible = visibleKeySet.has(target.series.stableKey);

              return (
                <div
                  key={target.series.stableKey}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isVisible}
                  onClick={() => toggleTarget(target.series.stableKey)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleTarget(target.series.stableKey);
                    }
                  }}
                  onMouseEnter={() => setHoveredKey(target.series.stableKey)}
                  onMouseLeave={() =>
                    setHoveredKey((prev) =>
                      prev === target.series.stableKey ? null : prev,
                    )
                  }
                  className={`grid ${TARGET_COLUMNS} cursor-pointer items-center gap-x-2.5 gap-y-2 border-b border-[var(--border)] px-4 py-2.5 last:border-b-0 transition-[background-color,opacity] hover:bg-[var(--row-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] sm:px-5 md:min-h-12 md:py-0 ${isVisible ? "" : "opacity-45 hover:opacity-75"}`}
                >
                  {/* Target Color Indicator + Name */}
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full border-[1.5px] border-solid transition-[background-color,box-shadow]"
                      style={{
                        borderColor: target.color,
                        backgroundColor: isVisible ? target.color : "transparent",
                        boxShadow: isVisible
                          ? `0 0 0 3px color-mix(in oklab, ${target.color} 18%, transparent)`
                          : "none",
                      }}
                    />
                    <span
                      title={target.series.label}
                      className={`truncate text-[14px] font-semibold ${isVisible ? "text-[var(--fg)]" : "text-[var(--fg-muted)]"}`}
                    >
                      {target.series.label}
                    </span>
                  </div>

                  <div className="min-w-0 max-md:col-span-full max-md:row-start-2">
                    <SignalStrip
                      buckets={target.buckets}
                      mode="loss-line"
                      zeroLossColor="var(--c-ok)"
                      height={16}
                      displayRangeHours={displayRangeHours}
                    />
                  </div>

                  {/* Min (>=768px) */}
                  <span className="km-num hidden text-right text-[13px] text-[var(--fg-muted)] whitespace-nowrap md:block">
                    {target.minMs !== null
                      ? `${Math.round(target.minMs)} ms`
                      : "—"}
                  </span>

                  {/* Avg */}
                  <span className="km-num text-right text-[13px] font-semibold text-[var(--fg)] whitespace-nowrap max-md:col-start-4 max-md:row-start-1">
                    <span className="sr-only">{text.latencyAvg} </span>
                    {target.avgMs !== null
                      ? `${Math.round(target.avgMs)} ms`
                      : "—"}
                  </span>

                  {/* Max (>=768px) */}
                  <span className="km-num hidden text-right text-[13px] text-[var(--fg-muted)] whitespace-nowrap md:block">
                    {target.maxMs !== null
                      ? `${Math.round(target.maxMs)} ms`
                      : "—"}
                  </span>

                  {/* Jitter (>=1024px) */}
                  <span className="km-num hidden text-right text-[13px] text-[var(--fg-muted)] whitespace-nowrap lg:block">
                    {target.jitterMs !== null
                      ? `${target.jitterMs.toFixed(1)} ms`
                      : "—"}
                  </span>

                  {/* Loss Badge */}
                  <div className="flex justify-end max-md:col-start-3 max-md:row-start-1">
                    <span className="sr-only">{text.latencyLoss} </span>
                    <LossBadge
                      lossPercent={target.lossPercent}
                      className="text-[13px]"
                    />
                  </div>

                  {/* Latest */}
                  <span className="km-num text-right text-[13px] font-semibold text-[var(--fg)] whitespace-nowrap max-md:col-start-2 max-md:row-start-1">
                    <span className="sr-only">{text.latencyLatest} </span>
                    {target.latestMs !== null
                      ? `${Math.round(target.latestMs)} ms`
                      : "—"}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
