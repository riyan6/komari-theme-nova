import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLiveData } from "@/contexts/LiveDataContext";
import { useRPC2Call } from "@/contexts/RPC2Context";
import { useCnyRates } from "@/hooks/useExchangeRates";
import { useFleetPingPreview } from "@/hooks/useFleetMetrics";
import { useNoiseProbe } from "@/hooks/useNoiseProbe";
import { useInstanceTab } from "@/contexts/InstanceTabContext";
import { api } from "@/lib/http";
import type { Record as LiveRecord } from "@/types/LiveData";
import type { QueryMetricsResponse } from "@/types/metrics";
import { liveDataToRecords } from "@/utils/RecordHelper";
import LoadChart from "./LoadChart";
import { InstanceDetails } from "./components/InstanceDetails";
import { InstanceQuickStats } from "./components/InstanceQuickStats";

const RECENT_POINT_LIMIT = 150;
/** 今日流量重新查询的间隔：24 小时累计值变化慢，60 秒刷新一次即可。 */
const TODAY_TRAFFIC_REFRESH_MS = 60_000;

export default function InstancePage() {
  const { t } = useTranslation();
  const { uuid } = useParams<{ uuid: string }>();
  const { tab: activeTab } = useInstanceTab();
  const { onRefresh } = useLiveData();
  const { call } = useRPC2Call();
  const { nodes, isLoading } = useNoiseProbe();
  const cnyRates = useCnyRates();

  const [recentState, setRecentState] = useState<{
    uuid: string | null;
    list: LiveRecord[];
  }>({
    uuid: null,
    list: [],
  });
  const [chartRealtimeActive, setChartRealtimeActive] = useState(true);
  const [todayTraffic, setTodayTraffic] = useState<{
    down: number | null;
    up: number | null;
  }>({ down: null, up: null });

  const node = useMemo(
    () => nodes.find((item) => item.uuid === uuid),
    [nodes, uuid],
  );
  const pingNodes = useMemo(() => (node ? [node] : []), [node]);
  const pingPreviewMap = useFleetPingPreview(pingNodes);
  const pingPreview = uuid ? (pingPreviewMap.get(uuid) ?? null) : null;
  const recentLoading = Boolean(uuid) && recentState.uuid !== uuid;

  const chartRecords = useMemo(
    () => liveDataToRecords(uuid ?? "", recentState.uuid === uuid ? recentState.list : []),
    [recentState, uuid],
  );

  const handleChartRealtimeChange = useCallback((active: boolean) => {
    setChartRealtimeActive(active);
  }, []);

  // Fetch initial recent points
  useEffect(() => {
    if (!uuid) {
      setRecentState({ uuid: null, list: [] });
      return;
    }

    const controller = new AbortController();
    api
      .get<{ data?: LiveRecord[] } | null>(`/api/recent/${uuid}`, {
        signal: controller.signal,
        expectSuccess: false,
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setRecentState({
            uuid,
            list: (data?.data ?? []).slice(-RECENT_POINT_LIMIT),
          });
        }
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setRecentState({ uuid, list: [] });
        }
      });

    return () => controller.abort();
  }, [uuid]);

  // Append WebSocket live ticks when in realtime view
  useEffect(() => {
    const unsubscribe = onRefresh((resp) => {
      if (!uuid || !chartRealtimeActive) return;
      const data = resp.data.data[uuid];
      if (!data) return;

      setRecentState((state) => {
        if (state.uuid !== uuid) return state;
        const exists = state.list.some(
          (item) => item.updated_at === data.updated_at,
        );
        if (exists) return state;
        return {
          uuid,
          list: [...state.list, data].slice(-RECENT_POINT_LIMIT),
        };
      });
    });

    return unsubscribe;
  }, [chartRealtimeActive, onRefresh, uuid]);

  // Query rolling 24h traffic totals for the details card.
  useEffect(() => {
    if (!uuid) {
      setTodayTraffic({ down: null, up: null });
      return;
    }

    let active = true;

    const seriesDelta = (
      series: QueryMetricsResponse["series"][number] | undefined,
    ) => {
      const values = (series?.points ?? [])
        .map((point) => point.value)
        .filter(
          (value): value is number =>
            typeof value === "number" && Number.isFinite(value),
        );
      if (values.length < 2) return null;
      const delta = values[values.length - 1] - values[0];
      return Number.isFinite(delta) && delta >= 0 ? delta : null;
    };

    const fetchTodayTraffic = () => {
      call<Record<string, unknown>, QueryMetricsResponse>(
        "public:queryMetrics",
        {
          metric_keys: ["net.total.up", "net.total.down"],
          entity_id: uuid,
          hours: 24,
          max_points: 48,
          aggregation: "max",
          fill_empty: false,
        },
        { timeout: 15000 },
      )
        .then((res) => {
          if (!active) return;
          const byKey = new Map(
            (res?.series ?? []).map((series) => [series.metric_key, series]),
          );
          setTodayTraffic({
            down: seriesDelta(byKey.get("net.total.down")),
            up: seriesDelta(byKey.get("net.total.up")),
          });
        })
        .catch(() => {
          if (active) setTodayTraffic({ down: null, up: null });
        });
    };

    fetchTodayTraffic();
    const timer = window.setInterval(
      fetchTodayTraffic,
      TODAY_TRAFFIC_REFRESH_MS,
    );

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [call, uuid]);

  if (!node) {
    return (
      <div className="space-y-6">
        <div className="km-glass flex flex-col items-center justify-center gap-3 p-12 text-center">
          <div className="text-[15px] font-medium text-[var(--fg)]">
            {isLoading ? t("status.waiting_telemetry") : t("status.no_nodes")}
          </div>
          <Link
            to="/"
            className="inline-flex h-8 items-center rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-solid)] px-4 text-[12px] font-medium text-[var(--fg)] hover:border-[var(--accent)]"
          >
            {t("common.returnToOverview")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="km-page-instance flex flex-col gap-5">
      {activeTab === "overview" && (
        <>
          <InstanceQuickStats node={node} todayTraffic={todayTraffic} />
          <InstanceDetails
            node={node}
            cnyRates={cnyRates}
            todayTraffic={todayTraffic}
            pingPreview={pingPreview}
          />
        </>
      )}

      <div className="min-w-0">
        <LoadChart
          data={chartRecords}
          realtimeLoading={recentLoading}
          onRealtimeActiveChange={handleChartRealtimeChange}
          tab={activeTab}
        />
      </div>
    </div>
  );
}
