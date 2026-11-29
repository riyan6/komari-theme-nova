import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Check } from "lucide-react";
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
  xTicksForRows,
} from "../loadChart/chartDomain";
import { formatValue, labelFormatter } from "../loadChart/format";
import type { ChartView } from "../loadChart/series";

export interface PingSectionProps {
  view: ChartView;
  metricSeries: MetricSeries[];
  ewmaEnabled: boolean;
  onToggleEwma: () => void;
  displayRangeHours?: number;
  isRealtime?: boolean;
  pingStatsMap?: ReadonlyMap<string, PingMetricStat>;
  uuid?: string;
  busy?: boolean;
}

export const PingSection: React.FC<PingSectionProps> = ({
  view,
  metricSeries,
  ewmaEnabled,
  onToggleEwma,
  displayRangeHours,
  isRealtime,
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
        lossBands: stableMatch?.lossBands ?? [],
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

  const rowTimeSet = useMemo(
    () => new Set(view.rows.map((r) => String(r.time))),
    [view.rows],
  );

  const visibleLossBands = useMemo(() => {
    const bands: Array<{ x1: string; x2: string; key: string }> = [];
    for (const target of computedTargets) {
      if (!visibleKeySet.has(target.series.stableKey)) continue;
      for (const band of target.lossBands) {
        if (rowTimeSet.has(band.startIso) && rowTimeSet.has(band.endIso)) {
          bands.push({
            x1: band.startIso,
            x2: band.endIso,
            key: `${target.series.stableKey}:${band.startIso}:${band.endIso}`,
          });
        }
      }
    }
    return bands.slice(0, 40);
  }, [computedTargets, rowTimeSet, visibleKeySet]);

  const xTicks = useMemo(() => xTicksForRows(view.rows), [view.rows]);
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

  const effectiveRangeHours =
    displayRangeHours ?? (isRealtime ? 1 : undefined);
  const formatTime = useMemo(
    () => labelFormatter(effectiveRangeHours),
    [effectiveRangeHours],
  );

  const toggleTarget = (stableKey: string) => {
    setHiddenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(stableKey)) next.delete(stableKey);
      else next.add(stableKey);
      return next;
    });
  };

  const selectAll = () => setHiddenKeys(new Set());
  const deselectAll = () =>
    setHiddenKeys(new Set(computedTargets.map((item) => item.series.stableKey)));

  return (
    <section id="ping" className="space-y-4">
      {/* 1. Compact Tool Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleEwma}
          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[12px] border px-3 text-[12px] font-medium transition-colors ${
            ewmaEnabled
              ? "border-[var(--accent-soft-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
              : "border-[var(--border)] bg-[var(--surface-glass)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
          }`}
        >
          <Activity size={13} />
          <span>{text.smoothPeaks}</span>
        </button>

        {computedTargets.length > 0 && (
          <div className="inline-flex items-center gap-1 text-[12px]">
            <button
              type="button"
              onClick={selectAll}
              className="cursor-pointer rounded-[10px] px-2.5 py-1 font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--track)] hover:text-[var(--fg)]"
            >
              {text.selectAll}
            </button>
            <span className="text-[var(--border-strong)]">/</span>
            <button
              type="button"
              onClick={deselectAll}
              className="cursor-pointer rounded-[10px] px-2.5 py-1 font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--track)] hover:text-[var(--fg)]"
            >
              {text.deselectAll}
            </button>
          </div>
        )}
      </div>

      {/* Empty State */}
      {computedTargets.length === 0 ? (
        <div
          className={`km-glass flex min-h-[200px] items-center justify-center p-6 text-[13px] text-[var(--fg-muted)] transition-opacity ${
            busy ? "opacity-60" : "opacity-100"
          }`}
        >
          {text.noPingData}
        </div>
      ) : (
        <>
          {/* 2. Large Multi-Line Latency Chart (360px) */}
          <div className="km-glass p-4 sm:p-5" aria-busy={busy}>
            <div className="h-[360px] w-full">
              {view.rows.length === 0 ? (
                <div className="km-num flex h-full items-center justify-center text-[12px] text-[var(--fg-subtle)]">
                  —
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={view.rows}
                    margin={{ top: 10, right: 12, bottom: 2, left: 4 }}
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
                      tick={{ fill: "var(--fg-subtle)", fontSize: 12 }}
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

                    {visibleLossBands.map((band) => (
                      <ReferenceArea
                        key={band.key}
                        yAxisId="left"
                        x1={band.x1}
                        x2={band.x2}
                        fill="#EF4444"
                        fillOpacity={0.1}
                        ifOverflow="extendDomain"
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
                          type="monotone"
                          dataKey={target.series.dataKey}
                          name={target.series.label}
                          yAxisId={target.series.yAxisId ?? "left"}
                          stroke={target.color}
                          strokeWidth={isRowHovered ? 3 : 2}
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

          {/* 3. Unified Glass Target Table (48-cell Loss Distribution + Min/Avg/Max/Jitter/Loss/Latest) */}
          <div className="km-glass rounded-[20px] p-4 sm:p-5 max-md:overflow-x-auto md:overflow-visible">
            <div className="min-w-[440px] md:min-w-0">
              <div className="grid grid-cols-[minmax(115px,1.1fr)_minmax(130px,2fr)_54px_58px_54px] md:grid-cols-[minmax(120px,1.1fr)_minmax(160px,2fr)_54px_54px_54px_58px_54px] lg:grid-cols-[minmax(130px,1.15fr)_minmax(180px,2.2fr)_56px_56px_56px_62px_58px_56px] items-center gap-2.5 border-b border-[var(--border)] pb-2.5 text-[12px] font-medium text-[var(--fg-muted)]">
                <span>{text.targetHeader}</span>
                <span className="truncate">
                  {text.lossDistribution} ·{" "}
                  {text.recentRangeLabel(effectiveRangeHours)}
                </span>
                <span className="hidden text-right md:block">
                  {text.latencyMin}
                </span>
                <span className="text-right">{text.latencyAvg}</span>
                <span className="hidden text-right md:block">
                  {text.latencyMax}
                </span>
                <span className="hidden text-right lg:block">
                  {text.latencyJitter}
                </span>
                <span className="text-right">{text.latencyLoss}</span>
                <span className="text-right">{text.latencyLatest}</span>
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
                    className={`grid h-14 cursor-pointer grid-cols-[minmax(115px,1.1fr)_minmax(130px,2fr)_54px_58px_54px] md:grid-cols-[minmax(120px,1.1fr)_minmax(160px,2fr)_54px_54px_54px_58px_54px] lg:grid-cols-[minmax(130px,1.15fr)_minmax(180px,2.2fr)_56px_56px_56px_62px_58px_56px] items-center gap-2.5 rounded-[12px] border-b border-[var(--border)] px-1.5 -mx-1.5 last:border-b-0 transition-all hover:bg-[var(--row-hover)] ${
                      isVisible ? "opacity-100" : "opacity-40"
                    }`}
                  >
                    {/* Target Checkbox + Name */}
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors"
                        style={{
                          borderColor: target.color,
                          backgroundColor: isVisible
                            ? target.color
                            : "transparent",
                        }}
                      >
                        {isVisible && (
                          <Check
                            size={11}
                            strokeWidth={3}
                            className="text-white"
                          />
                        )}
                      </span>
                      <span
                        title={target.series.label}
                        className="truncate text-[14px] font-semibold text-[var(--fg)]"
                      >
                        {target.series.label}
                      </span>
                    </div>

                    {/* 48-cell Packet Loss Distribution Strip */}
                    <div className="min-w-0">
                      <SignalStrip
                        buckets={target.buckets}
                        mode="loss"
                        zeroLossColor="var(--signal-zero-loss)"
                        height={16}
                        gap={2}
                        radius={3}
                        minBarWidth={5}
                        displayRangeHours={effectiveRangeHours}
                      />
                    </div>

                    {/* Min (>=768px) */}
                    <span className="km-num hidden text-right text-[13px] text-[var(--fg-muted)] whitespace-nowrap md:block">
                      {target.minMs !== null
                        ? `${Math.round(target.minMs)} ms`
                        : "—"}
                    </span>

                    {/* Avg */}
                    <span className="km-num text-right text-[13px] font-semibold text-[var(--fg)] whitespace-nowrap">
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
                    <div className="flex justify-end">
                      <LossBadge
                        lossPercent={target.lossPercent}
                        className="w-[54px]"
                      />
                    </div>

                    {/* Latest */}
                    <span className="km-num text-right text-[13px] font-semibold text-[var(--fg)] whitespace-nowrap">
                      {target.latestMs !== null
                        ? `${Math.round(target.latestMs)} ms`
                        : "—"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
