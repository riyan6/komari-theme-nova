import { memo, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowUpDown,
  Cpu,
  HardDrive,
  MemoryStick,
  Network,
} from "lucide-react";
import { useNodeList } from "@/contexts/NodeListContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { StatusDot } from "@/components/koumei";
import type { InstanceTabKey } from "@/components/InstanceTabs";
import { useKoumeiText } from "@/lib/koumei-i18n";
import type { MetricColorKey } from "@/lib/koumei-tokens";
import type { RecordFormat } from "@/utils/RecordHelper";
import { PING_LATENCY_METRIC } from "@/utils/metricSeries";
import ChartBlock, { type SeriesVisualSpec } from "./components/ChartBlock";
import { PingSection } from "./components/PingSection";
import TimeRangeTabs from "./components/TimeRangeTabs";
import { hasRealtimeSource } from "./loadChart/catalog";
import { buildChartView } from "./loadChart/series";
import type { DashboardChart } from "./loadChart/types";
import { useMetricCatalog } from "./loadChart/useMetricCatalog";
import { useMetricQueries } from "./loadChart/useMetricQueries";
import { useTimeRange } from "./loadChart/useTimeRange";

type LoadChartProps = {
  data: RecordFormat[];
  realtimeLoading?: boolean;
  onRealtimeActiveChange?: (active: boolean) => void;
  tab: InstanceTabKey;
};

const CHART_AGGREGATION = "avg" as const;
const EMPTY_CHARTS: DashboardChart[] = [];
const CHART_ERROR_CLASS = "rounded-[14px] border border-[var(--c-danger)] bg-[var(--c-danger-50)] px-4 py-2.5 text-[13px] text-[var(--c-danger-600)]";

const getEmbeddedCellClass = (index: number, wide?: boolean): string => {
  if (wide) return "border-t border-[var(--border)] md:col-span-2";
  if (index === 0) return "";
  if (index === 1) {
    return "border-t border-[var(--border)] md:border-t-0 md:border-l";
  }
  return index % 2 === 1
    ? "border-t border-[var(--border)] md:border-l"
    : "border-t border-[var(--border)]";
};

type PerfCardSpec = {
  chart: DashboardChart;
  icon: React.ReactNode;
  accentColor: MetricColorKey;
  seriesVisuals: Record<string, SeriesVisualSpec>;
  isCpu?: boolean;
  compactY?: boolean;
  wide?: boolean;
};

const LoadChart = ({
  data = [],
  realtimeLoading = false,
  onRealtimeActiveChange,
  tab,
}: LoadChartProps) => {
  const { t } = useTranslation();
  const text = useKoumeiText();
  const isMobile = useIsMobile();
  const maxTimeTicks = isMobile ? 3 : 5;
  const { uuid } = useParams<{ uuid: string }>();
  const { nodeList } = useNodeList();
  const node = nodeList?.find((item) => item.uuid === uuid);
  const {
    definitionMap,
    pingTasks,
    pingTasksLoaded,
    pingTaskMap,
  } = useMetricCatalog();

  const perfTimeRange = useTimeRange(
    "perf",
    tab === "overview" ? onRealtimeActiveChange : undefined,
  );
  const latencyTimeRange = useTimeRange("latency");
  const [ewmaEnabled, setEwmaEnabled] = useState(false);

  const nodeEligibleForPing =
    !!uuid &&
    (!pingTasksLoaded ||
      pingTasks.some(
        ({ clients }) =>
          !Array.isArray(clients) || clients.length === 0 || clients.includes(uuid),
      ));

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
          id: "connections-process",
          title: `${text.connections} · ${text.processes}`,
          metrics: ["connections.tcp", "connections.udp", "process.count"],
          size: "large",
        },
        icon: <Network size={16} />,
        accentColor: "load",
        compactY: true,
        wide: true,
        seriesVisuals: {
          "connections.tcp": {
            color: "var(--c-load)",
            textColor: "var(--c-load-600)",
            label: "TCP",
          },
          "connections.udp": {
            color: "var(--c-disk)",
            textColor: "var(--c-disk-600)",
            label: "UDP",
          },
          "process.count": {
            color: "var(--c-traffic)",
            textColor: "var(--c-traffic-600)",
            label: t("chart.process"),
          },
        },
      },
    ],
    [t, text.connections, text.processes],
  );

  const pingCharts = useMemo<DashboardChart[]>(
    () => [{
      id: "ping",
      title: t("nodeCard.ping"),
      metrics: [PING_LATENCY_METRIC],
      size: "large",
    }],
    [t],
  );

  const perfCharts = useMemo(() => perfCards.map((card) => card.chart), [perfCards]);
  const perfQuery = useMetricQueries({
    uuid,
    charts: tab === "overview" ? perfCharts : EMPTY_CHARTS,
    isRealtime: perfTimeRange.isRealtime,
    hours: perfTimeRange.queryHours,
    aggregation: CHART_AGGREGATION,
  });
  const latencyQuery = useMetricQueries({
    uuid: nodeEligibleForPing && tab === "network" ? uuid : undefined,
    charts: tab === "network" ? pingCharts : EMPTY_CHARTS,
    isRealtime: false,
    hours: latencyTimeRange.queryHours,
    aggregation: CHART_AGGREGATION,
  });
  const latencySeries = latencyQuery.metricSeries;

  const pingView = useMemo(() => {
    if (!nodeEligibleForPing) return null;

    return buildChartView({
      chart: pingCharts[0],
      metricSeries: latencySeries,
      records: [],
      node: undefined,
      definitionMap,
      pingTaskMap,
      isRealtime: false,
      ewmaEnabled,
      t,
    });
  }, [
    definitionMap,
    ewmaEnabled,
    latencySeries,
    nodeEligibleForPing,
    pingCharts,
    pingTaskMap,
    t,
  ]);
  const latencyTimeControl = <TimeRangeTabs range={latencyTimeRange} />;

  return (
    <div className="space-y-5">
      {tab === "overview" && (
        <section
          id="performance"
          aria-label={text.perfSection}
          className="km-glass scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 md:px-5 md:pt-5 lg:px-6 lg:pt-6">
            <TimeRangeTabs range={perfTimeRange} />
            <div className="hidden items-center gap-2 text-[13px] sm:inline-flex">
              {perfTimeRange.isRealtime ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--c-ok-600)]">
                  <StatusDot status="online" size={7} />
                  <span>{t("common.real_time")}</span>
                </span>
              ) : (
                <span className="km-num text-[var(--fg-muted)]">
                  {text.recentRangeLabel(perfTimeRange.displayRangeHours)}
                </span>
              )}
            </div>
          </div>

          {perfQuery.error && (
            <div
              role="alert"
              className={`${CHART_ERROR_CLASS} mx-4 mt-4 md:mx-5 lg:mx-6`}
            >
              {perfQuery.error}
            </div>
          )}

          <div id="perf" className="grid grid-cols-1 md:grid-cols-2">
            {perfCards.map((spec, index) => {
              const usesRealtime =
                perfTimeRange.isRealtime && spec.chart.metrics.some(hasRealtimeSource);
              const busy =
                (perfQuery.metricsLoading &&
                  spec.chart.metrics.some((key) => perfQuery.metricKeys.includes(key))) ||
                (usesRealtime && realtimeLoading);

              const view = buildChartView({
                chart: spec.chart,
                metricSeries: perfQuery.metricSeries,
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
                  isCpu={spec.isCpu}
                  compactY={spec.compactY}
                  displayRangeHours={perfTimeRange.displayRangeHours}
                  maxTimeTicks={isMobile ? 3 : spec.wide ? 6 : 4}
                  busy={busy}
                  embedded
                  className={getEmbeddedCellClass(index, spec.wide)}
                />
              );
            })}
          </div>
        </section>
      )}

      {tab === "network" && (
        <section
          id="latency"
          aria-label={text.pingSection}
          className="scroll-mt-24 space-y-3"
        >
          {latencyQuery.error && <div role="alert" className={CHART_ERROR_CLASS}>{latencyQuery.error}</div>}
          {pingView ? (
            <PingSection
              key={uuid}
              timeControl={latencyTimeControl}
              view={pingView}
              metricSeries={latencySeries}
              ewmaEnabled={ewmaEnabled}
              onToggleEwma={() => setEwmaEnabled((prev) => !prev)}
              displayRangeHours={latencyTimeRange.queryHours}
              maxTimeTicks={maxTimeTicks}
              pingStatsMap={latencyQuery.pingStatsMap}
              uuid={uuid}
              busy={latencyQuery.metricsLoading}
            />
          ) : (
            <>
              {latencyTimeControl}
              <div className="km-glass flex min-h-24 items-center justify-center p-5 text-[13px] text-[var(--fg-muted)]">
                {text.noPingConfigured}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
};

export default memo(LoadChart);
