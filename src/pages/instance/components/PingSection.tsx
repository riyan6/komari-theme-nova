import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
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

const formatLatencyMs = (value: number | null, decimals = 0): string => {
  if (value === null || !Number.isFinite(value)) return "—";
  return decimals > 0 ? `${value.toFixed(decimals)} ms` : `${Math.round(value)} ms`;
};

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
  const { t } = useTranslation();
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

  const showAllTargets = () => {
    setHiddenKeys(new Set());
  };

  const hasHiddenTargets =
    computedTargets.length > 0 && visibleKeySet.size < computedTargets.length;

  const ewmaButton = (
    <button
      type="button"
      aria-pressed={ewmaEnabled}
      onClick={onToggleEwma}
      className={`ml-auto inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-medium transition-colors ${
        ewmaEnabled
          ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
          : "border-[var(--border)] bg-[var(--surface-solid)]/70 text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
      }`}
    >
      <Activity size={13} aria-hidden="true" />
      <span>{text.smoothPeaks}</span>
    </button>
  );

  return (
    <section id="ping" className="km-glass overflow-clip">
      <div className="grid grid-cols-1 lg:h-[518px] lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]">
        {/* Left Sidebar: Fixed-Height Scrollable Target List */}
        <aside
          aria-label={text.targetHeader}
          className="flex min-h-0 max-h-[300px] flex-col border-b border-[var(--border)] lg:h-full lg:max-h-none lg:border-b-0 lg:border-r"
        >
          <div className="flex min-h-[50px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2 md:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-[13px] font-semibold text-[var(--fg)]">
                {text.targetHeader}
              </span>
              <span className="km-num inline-flex h-5 items-center rounded-[6px] bg-[var(--track)] px-1.5 text-[12px] font-medium text-[var(--fg-muted)]">
                {computedTargets.length}
              </span>
            </div>
            {hasHiddenTargets && (
              <button
                type="button"
                onClick={showAllTargets}
                className="cursor-pointer text-[12px] font-medium text-[var(--accent-text)] hover:underline"
              >
                {text.selectAll}
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {computedTargets.length === 0 ? (
              busy ? (
                <div aria-hidden="true" className="divide-y divide-[var(--border)]">
                  {[0, 1, 2, 3].map((slot) => (
                    <div key={slot} className="space-y-2 px-4 py-3.5 md:px-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="h-3.5 w-28 rounded bg-[var(--track)]" />
                        <div className="h-3.5 w-16 rounded bg-[var(--track)]" />
                      </div>
                      <div className="h-3 w-48 rounded bg-[var(--track)]/70" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-full min-h-[160px] items-center justify-center p-6 text-center text-[13px] text-[var(--fg-subtle)]">
                  —
                </div>
              )
            ) : (
              computedTargets.map((target) => {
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
                    className={`cursor-pointer border-b border-[var(--border)] px-4 py-3 last:border-b-0 transition-[background-color,opacity] hover:bg-[var(--row-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] md:px-5 ${
                      isVisible ? "" : "opacity-45 hover:opacity-75"
                    }`}
                  >
                    {/* Row 1: Color Dot + Name | Loss + Latest */}
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full border-[1.5px] border-solid transition-[background-color,box-shadow]"
                          style={{
                            borderColor: target.color,
                            backgroundColor: isVisible
                              ? target.color
                              : "transparent",
                            boxShadow: isVisible
                              ? `0 0 0 3px color-mix(in oklab, ${target.color} 18%, transparent)`
                              : "none",
                          }}
                        />
                        <span
                          title={target.series.label}
                          className={`truncate text-[14px] font-semibold ${
                            isVisible
                              ? "text-[var(--fg)]"
                              : "text-[var(--fg-muted)]"
                          }`}
                        >
                          {target.series.label}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="sr-only">{text.latencyLoss} </span>
                        <LossBadge
                          lossPercent={target.lossPercent}
                          className="text-[12px]"
                        />
                        <span className="km-num text-right text-[13px] font-semibold text-[var(--fg)] whitespace-nowrap">
                          <span className="sr-only">{text.latencyLatest} </span>
                          {formatLatencyMs(target.latestMs)}
                        </span>
                      </div>
                    </div>

                    {/* Row 2: Direct Text Summary (Avg, Min, Max, Jitter) */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-5 text-[12px] leading-relaxed tabular-nums text-[var(--fg-muted)]">
                      <span className="whitespace-nowrap">
                        <span className="text-[var(--fg-subtle)]">
                          {text.latencyAvg}{" "}
                        </span>
                        <span className="km-num font-medium text-[var(--fg)]">
                          {formatLatencyMs(target.avgMs)}
                        </span>
                      </span>
                      <span className="whitespace-nowrap">
                        <span className="text-[var(--fg-subtle)]">
                          {text.latencyMin}{" "}
                        </span>
                        <span className="km-num font-normal text-[var(--fg-muted)]">
                          {formatLatencyMs(target.minMs)}
                        </span>
                      </span>
                      <span className="whitespace-nowrap">
                        <span className="text-[var(--fg-subtle)]">
                          {text.latencyMax}{" "}
                        </span>
                        <span className="km-num font-normal text-[var(--fg-muted)]">
                          {formatLatencyMs(target.maxMs)}
                        </span>
                      </span>
                      <span className="whitespace-nowrap">
                        <span className="text-[var(--fg-subtle)]">
                          {text.latencyJitter}{" "}
                        </span>
                        <span className="km-num font-normal text-[var(--fg-muted)]">
                          {formatLatencyMs(target.jitterMs, 1)}
                        </span>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Area: Fixed-Position Compact Header Controls + Latency Line Chart */}
        <div className="flex min-w-0 flex-col lg:h-full lg:min-h-0">
          <div className="flex min-h-[50px] shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] px-4 py-2 md:px-5 lg:px-6">
            <div className="min-w-0 max-w-full">{timeControl}</div>
            {ewmaButton}
          </div>

          <div className="min-w-0 flex-1 p-4 md:p-5 lg:min-h-0 lg:p-6" aria-busy={busy}>
            <div className="h-[300px] w-full sm:h-[340px] lg:h-full">
              {view.rows.length === 0 ? (
                <div className="flex h-full items-center justify-center text-[13px] text-[var(--fg-muted)]">
                  {busy ? t("loading") : text.noPingData}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={view.rows}
                    margin={{
                      top: 10,
                      right: TIME_AXIS_END_MARGIN,
                      bottom: 2,
                      left: 4,
                    }}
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
        </div>
      </div>
    </section>
  );
};
