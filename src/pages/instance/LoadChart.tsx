import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";
import {
  Activity,
  ArrowUpDown,
  Cpu,
  HardDrive,
  MemoryStick,
  Network,
  Radio,
} from "lucide-react";
import { useNodeList } from "@/contexts/NodeListContext";
import { useRPC2Call } from "@/contexts/RPC2Context";
import { useKoumeiText } from "@/lib/koumei-i18n";
import {
  LOSS_ALERT,
  LOSS_NOTICE,
  type MetricColorKey,
} from "@/lib/koumei-tokens";
import type { PingMetricStat, PingMetricStatsResponse } from "@/types/metrics";
import type { RecordFormat } from "@/utils/RecordHelper";
import { PING_LATENCY_METRIC } from "@/utils/metricSeries";
import ChartBlock, { type SeriesVisualSpec } from "./components/ChartBlock";
import { PingSection } from "./components/PingSection";
import TimeRangeTabs from "./components/TimeRangeTabs";
import { hasRealtimeSource } from "./loadChart/catalog";
import { HISTORY_MAX_POINTS } from "./loadChart/constants";
import { buildChartView, type ChartView } from "./loadChart/series";
import type { DashboardChart } from "./loadChart/types";
import { useMetricCatalog } from "./loadChart/useMetricCatalog";
import { useMetricQueries } from "./loadChart/useMetricQueries";
import { useTimeRange } from "./loadChart/useTimeRange";

export const DEFAULT_DETAIL_TAB = "latency" as const;
export type DetailTabKey = "latency" | "performance";

type LoadChartProps = {
  data: RecordFormat[];
  realtimeLoading?: boolean;
  onRealtimeActiveChange?: (active: boolean) => void;
};

const CHART_AGGREGATION = "avg" as const;
const LATENCY_RANGE_STORAGE_KEY = "komari-instance-latency-time-range";
const PERF_RANGE_STORAGE_KEY = "komari-instance-perf-time-range";

type PerfCardSpec = {
  chart: DashboardChart;
  icon: React.ReactNode;
  accentColor: MetricColorKey;
  seriesVisuals: Record<string, SeriesVisualSpec>;
  isCpu?: boolean;
  compactY?: boolean;
};

function readTabFromHash(): DetailTabKey | null {
  if (typeof window === "undefined") return null;
  if (window.location.hash === "#latency") return "latency";
  if (window.location.hash === "#performance") return "performance";
  return null;
}

function writeTabHash(tab: DetailTabKey) {
  if (typeof window === "undefined") return;
  const targetHash = `#${tab}`;
  if (window.location.hash === targetHash) return;
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${window.location.search}${targetHash}`,
  );
}

const LoadChart = ({
  data = [],
  realtimeLoading = false,
  onRealtimeActiveChange,
}: LoadChartProps) => {
  const { t } = useTranslation();
  const text = useKoumeiText();
  const reducedMotion = useReducedMotion();
  const { call } = useRPC2Call();
  const { uuid } = useParams<{ uuid: string }>();
  const { nodeList } = useNodeList();
  const node = nodeList?.find((item) => item.uuid === uuid);
  const {
    maxMetricRetentionDays,
    definitionMap,
    pingTasks,
    pingTasksLoaded,
    pingTaskMap,
  } = useMetricCatalog();

  const latencyTimeRange = useTimeRange(
    maxMetricRetentionDays,
    undefined,
    LATENCY_RANGE_STORAGE_KEY,
  );
  const perfTimeRange = useTimeRange(
    maxMetricRetentionDays,
    onRealtimeActiveChange,
    PERF_RANGE_STORAGE_KEY,
  );

  const [selectedTab, setSelectedTab] = useState<DetailTabKey>(
    () => readTabFromHash() ?? DEFAULT_DETAIL_TAB,
  );
  const [ewmaEnabled, setEwmaEnabled] = useState(false);
  const [probedPingState, setProbedPingState] = useState<{
    uuid: string | null;
    rangeKey: string;
    stats: PingMetricStat[];
  }>({ uuid: null, rangeKey: "", stats: [] });
  const [confirmedPingUuid, setConfirmedPingUuid] = useState<string | null>(
    null,
  );

  // Sync tab selection when switching nodes or when browser hash changes
  useEffect(() => {
    setConfirmedPingUuid(null);
    setSelectedTab(readTabFromHash() ?? DEFAULT_DETAIL_TAB);
  }, [uuid]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = readTabFromHash();
      if (parsed) setSelectedTab(parsed);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const nodeEligibleForPing = useMemo(() => {
    if (!uuid) return false;
    if (!pingTasksLoaded) return true;
    if (pingTasks.length === 0) return false;
    const allRestricted = pingTasks.every(
      (task) => Array.isArray(task.clients) && task.clients.length > 0,
    );
    if (!allRestricted) return true;
    return pingTasks.some((task) => task.clients?.includes(uuid));
  }, [pingTasks, pingTasksLoaded, uuid]);

  const latencyProbeRangeKey = useMemo(
    () => JSON.stringify([uuid, latencyTimeRange.metricRangeParams]),
    [latencyTimeRange.metricRangeParams, uuid],
  );

  // Lightweight ping stats probe so Latency tab availability & loss dot stay accurate under both tabs
  useEffect(() => {
    if (!uuid || !nodeEligibleForPing) {
      setProbedPingState({ uuid: null, rangeKey: "", stats: [] });
      return;
    }

    let active = true;
    call<Record<string, unknown>, PingMetricStatsResponse>(
      "public:getPingMetricStats",
      {
        entity_id: uuid,
        ...latencyTimeRange.metricRangeParams,
        max_points: HISTORY_MAX_POINTS,
      },
      { timeout: 30000 },
    )
      .then((result) => {
        if (!active) return;
        const stats = Array.isArray(result?.stats) ? result.stats : [];
        if (stats.length > 0) {
          setConfirmedPingUuid(uuid);
        }
        setProbedPingState({
          uuid,
          rangeKey: latencyProbeRangeKey,
          stats,
        });
      })
      .catch(() => {
        if (!active) return;
        setProbedPingState({
          uuid,
          rangeKey: latencyProbeRangeKey,
          stats: [],
        });
      });

    return () => {
      active = false;
    };
  }, [
    call,
    latencyProbeRangeKey,
    latencyTimeRange.metricRangeParams,
    nodeEligibleForPing,
    uuid,
  ]);

  const perfCards = useMemo<PerfCardSpec[]>(
    (): PerfCardSpec[] => [
      {
        chart: {
          id: "cpu",
          title: t("chart.cpu_usage"),
          metrics: ["cpu.usage"],
          size: "small",
        },
        icon: <Cpu size={16} />,
        accentColor: "cpu",
        isCpu: true,
        seriesVisuals: {
          "cpu.usage": { color: "var(--c-cpu)", label: "CPU" },
        },
      },
      {
        chart: {
          id: "memory",
          title: `${t("nodeCard.ram")} · ${t("nodeCard.swap")}`,
          metrics: ["memory.used", "swap.used"],
          size: "small",
        },
        icon: <MemoryStick size={16} />,
        accentColor: "mem",
        seriesVisuals: {
          "memory.used": {
            color: "var(--c-mem)",
            label: t("nodeCard.ram"),
          },
          "swap.used": {
            color: "var(--c-swap)",
            dashed: true,
            label: t("nodeCard.swap"),
          },
        },
      },
      {
        chart: {
          id: "disk",
          title: t("nodeCard.disk"),
          metrics: ["disk.used"],
          size: "small",
        },
        icon: <HardDrive size={16} />,
        accentColor: "disk",
        seriesVisuals: {
          "disk.used": {
            color: "var(--c-disk)",
            label: t("nodeCard.disk"),
          },
        },
      },
      {
        chart: {
          id: "network",
          title: t("nodeCard.networkSpeed"),
          metrics: ["net.in.rate", "net.out.rate"],
          size: "small",
        },
        icon: <ArrowUpDown size={16} />,
        accentColor: "down",
        seriesVisuals: {
          "net.in.rate": {
            color: "var(--c-down)",
            label: `↓ ${t("dashboard.downloadRate")}`,
          },
          "net.out.rate": {
            color: "var(--c-up)",
            label: `↑ ${t("dashboard.uploadRate")}`,
          },
        },
      },
      {
        chart: {
          id: "connections",
          title: text.connections,
          metrics: ["connections.tcp", "connections.udp"],
          size: "small",
        },
        icon: <Network size={16} />,
        accentColor: "load",
        compactY: true,
        seriesVisuals: {
          "connections.tcp": { color: "#F87171", label: "TCP" },
          "connections.udp": { color: "#34D399", label: "UDP" },
        },
      },
      {
        chart: {
          id: "process",
          title: text.processes,
          metrics: ["process.count"],
          size: "small",
        },
        icon: <Activity size={16} />,
        accentColor: "mem",
        compactY: true,
        seriesVisuals: {
          "process.count": {
            color: "var(--c-mem)",
            label: t("chart.process"),
          },
        },
      },
    ],
    [t, text.connections, text.processes],
  );

  const pingChart = useMemo<DashboardChart>(
    () => ({
      id: "ping",
      title: t("nodeCard.ping"),
      metrics: [PING_LATENCY_METRIC],
      size: "large",
    }),
    [t],
  );

  const pingProbeLoaded =
    Boolean(uuid) && probedPingState.rangeKey === latencyProbeRangeKey;
  const nodeHasProbedStats =
    probedPingState.uuid === uuid && probedPingState.stats.length > 0;
  const hasLatencyTab =
    Boolean(uuid) &&
    nodeEligibleForPing &&
    (confirmedPingUuid === uuid ||
      nodeHasProbedStats ||
      !pingTasksLoaded ||
      !pingProbeLoaded);

  const activeTab: DetailTabKey = hasLatencyTab ? selectedTab : "performance";
  const activeTimeRange =
    activeTab === "latency" ? latencyTimeRange : perfTimeRange;

  const activeCharts = useMemo(
    () =>
      activeTab === "latency"
        ? [pingChart]
        : perfCards.map((card) => card.chart),
    [activeTab, perfCards, pingChart],
  );

  const { metricSeries, metricKeys, metricsLoading, error, pingStatsMap } =
    useMetricQueries({
      uuid,
      charts: activeCharts,
      isRealtime: activeTimeRange.isRealtime,
      metricRangeParams: activeTimeRange.metricRangeParams,
      aggregation: CHART_AGGREGATION,
    });

  // Fallback confirmation if queryMetrics already returned ping series before probe resolved
  useEffect(() => {
    if (!uuid || activeTab !== "latency" || metricsLoading) return;
    if (
      metricSeries.some(
        (s) => s.metric_key === PING_LATENCY_METRIC && s.points.length > 0,
      )
    ) {
      setConfirmedPingUuid(uuid);
    }
  }, [activeTab, metricSeries, metricsLoading, uuid]);

  // Keep URL hash synced with current resolved tab (#latency / #performance)
  useEffect(() => {
    if (!pingTasksLoaded) return;
    if (!hasLatencyTab || confirmedPingUuid === uuid || readTabFromHash() !== null) {
      writeTabHash(activeTab);
    }
  }, [activeTab, confirmedPingUuid, hasLatencyTab, pingTasksLoaded, uuid]);

  const handleSelectTab = useCallback((tab: DetailTabKey) => {
    setSelectedTab(tab);
    writeTabHash(tab);
  }, []);

  const pingView = useMemo<ChartView>(() => {
    if (activeTab !== "latency") {
      return {
        series: [],
        axes: [],
        rows: [],
        ticks: [],
        config: {},
        latestText: "",
      };
    }
    return buildChartView({
      chart: pingChart,
      metricSeries,
      records: data,
      node,
      definitionMap,
      pingTaskMap,
      isRealtime: latencyTimeRange.isRealtime,
      ewmaEnabled,
      t,
    });
  }, [
    activeTab,
    data,
    definitionMap,
    ewmaEnabled,
    latencyTimeRange.isRealtime,
    metricSeries,
    node,
    pingChart,
    pingTaskMap,
    t,
  ]);

  const effectivePingStats = useMemo(() => {
    if (activeTab === "latency" && pingStatsMap.size > 0) {
      return Array.from(pingStatsMap.values());
    }
    if (probedPingState.uuid === uuid) {
      return probedPingState.stats;
    }
    return [];
  }, [activeTab, pingStatsMap, probedPingState.stats, probedPingState.uuid, uuid]);

  const maxPingLoss = useMemo(() => {
    let max = 0;
    for (const stat of effectivePingStats) {
      if (typeof stat.loss === "number" && Number.isFinite(stat.loss)) {
        max = Math.max(max, stat.loss);
      }
    }
    return max;
  }, [effectivePingStats]);

  const pingTabDotColor =
    maxPingLoss >= LOSS_ALERT
      ? "#EF4444"
      : maxPingLoss >= LOSS_NOTICE
        ? "#F97316"
        : null;

  const pingBusy =
    activeTab === "latency" &&
    metricsLoading &&
    metricKeys.includes(PING_LATENCY_METRIC);

  const tabs: Array<{
    key: DetailTabKey;
    label: string;
    icon: React.ReactNode;
    dotColor: string | null;
  }> = [
    ...(hasLatencyTab
      ? [
          {
            key: "latency" as const,
            label: text.pingSection,
            icon: <Radio size={16} />,
            dotColor: pingTabDotColor,
          },
        ]
      : []),
    {
      key: "performance",
      label: text.perfSection,
      icon: <Activity size={16} />,
      dotColor: null,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Underline Tab Bar + Active Tab TimeRangeTabs */}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-[var(--border)]">
        <div
          role="tablist"
          aria-label="Detail view"
          className="flex items-center gap-6"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.key)}
                className={`relative inline-flex cursor-pointer items-center gap-2 py-2.5 text-[16px] font-semibold transition-colors ${
                  isActive
                    ? "text-[var(--accent-text)]"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {tab.icon}
                <span className="relative pr-0.5">
                  {tab.label}
                  {tab.dotColor && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-2 top-0.5 h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: tab.dotColor }}
                    />
                  )}
                </span>
                {isActive && (
                  <motion.span
                    layoutId={
                      reducedMotion ? undefined : "koumei-detail-tab-underline"
                    }
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-[var(--accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="pb-2">
          <TimeRangeTabs
            views={activeTimeRange.timeViews}
            value={activeTimeRange.selectedView.key}
            onChange={activeTimeRange.setViewKey}
            isCustomRange={activeTimeRange.isCustomRange}
            customDraftRange={activeTimeRange.customDraftRange}
            customRangeError={activeTimeRange.customRangeError}
            onUpdateCustomDraft={activeTimeRange.updateCustomDraft}
            onSelectRecentRange={activeTimeRange.selectRecentRange}
            onApplyCustomRange={activeTimeRange.applyCustomRange}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-[14px] border border-[var(--c-danger)] bg-[var(--c-danger-50)] px-4 py-2.5 text-[13px] text-[var(--c-danger-600)]">
          {error}
        </div>
      )}

      {/* Active Tab Panel (on-demand data & 150ms fade-in) */}
      <motion.div
        key={activeTab}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15, ease: "easeOut" }}
      >
        {activeTab === "latency" ? (
          <PingSection
            view={pingView}
            metricSeries={metricSeries}
            ewmaEnabled={ewmaEnabled}
            onToggleEwma={() => setEwmaEnabled((prev) => !prev)}
            displayRangeHours={latencyTimeRange.displayRangeHours}
            isRealtime={latencyTimeRange.isRealtime}
            pingStatsMap={pingStatsMap}
            uuid={uuid}
            busy={pingBusy}
          />
        ) : (
          <section id="perf" className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {perfCards.map((spec) => {
              const usesRealtime =
                perfTimeRange.isRealtime &&
                spec.chart.metrics.some(hasRealtimeSource);
              const busy =
                (metricsLoading &&
                  spec.chart.metrics.some((k) => metricKeys.includes(k))) ||
                (usesRealtime && realtimeLoading);

              const view = buildChartView({
                chart: spec.chart,
                metricSeries,
                records: data,
                node,
                definitionMap,
                pingTaskMap,
                isRealtime: perfTimeRange.isRealtime,
                ewmaEnabled: false,
                t,
              });

              return (
                <ChartBlock
                  key={spec.chart.id}
                  title={spec.chart.title}
                  icon={spec.icon}
                  accentColor={spec.accentColor}
                  view={view}
                  seriesVisuals={spec.seriesVisuals}
                  syncId="koumei-perf"
                  isCpu={spec.isCpu}
                  compactY={spec.compactY}
                  displayRangeHours={perfTimeRange.displayRangeHours}
                  busy={busy}
                />
              );
            })}
          </section>
        )}
      </motion.div>
    </div>
  );
};

export default memo(LoadChart);
