import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useLiveData } from "@/contexts/LiveDataContext";
import { useRPC2Call } from "@/contexts/RPC2Context";
import { useCnyRates } from "@/hooks/useExchangeRates";
import { useNoiseProbe } from "@/hooks/useNoiseProbe";
import { api } from "@/lib/http";
import type { Record as LiveRecord } from "@/types/LiveData";
import type { QueryMetricsResponse } from "@/types/metrics";
import { liveDataToRecords } from "@/utils/RecordHelper";
import LoadChart from "./LoadChart";
import { InstanceHeroCard } from "./components/InstanceHeroCard";
import { InstanceSidebar } from "./components/InstanceSidebar";
import { InstanceTopBar } from "./components/InstanceTopBar";

const RECENT_POINT_LIMIT = 150;

export default function InstancePage() {
  const { t } = useTranslation();
  const { uuid } = useParams<{ uuid: string }>();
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
  const [peak24h, setPeak24h] = useState<{
    down: number | null;
    up: number | null;
  }>({ down: null, up: null });

  const node = useMemo(
    () => nodes.find((item) => item.uuid === uuid),
    [nodes, uuid],
  );
  const recent = recentState.list;
  const recentLoading = Boolean(uuid) && recentState.uuid !== uuid;

  const chartRecords = useMemo(
    () => liveDataToRecords(uuid ?? "", recent),
    [uuid, recent],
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

  // Query 24h peak network rate for Sidebar Traffic card
  useEffect(() => {
    if (!uuid) {
      setPeak24h({ down: null, up: null });
      return;
    }

    let active = true;
    call<Record<string, unknown>, QueryMetricsResponse>(
      "public:queryMetrics",
      {
        metric_keys: ["net.in.rate", "net.out.rate"],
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
        let maxDown: number | null = null;
        let maxUp: number | null = null;
        for (const series of res?.series ?? []) {
          for (const pt of series.points ?? []) {
            if (typeof pt.value !== "number" || !Number.isFinite(pt.value)) {
              continue;
            }
            if (series.metric_key === "net.in.rate") {
              maxDown =
                maxDown === null ? pt.value : Math.max(maxDown, pt.value);
            } else if (series.metric_key === "net.out.rate") {
              maxUp = maxUp === null ? pt.value : Math.max(maxUp, pt.value);
            }
          }
        }
        setPeak24h({ down: maxDown, up: maxUp });
      })
      .catch(() => {
        if (active) setPeak24h({ down: null, up: null });
      });

    return () => {
      active = false;
    };
  }, [call, uuid]);

  if (!node) {
    return (
      <div className="space-y-6">
        <InstanceTopBar nodes={nodes} currentUuid={uuid ?? ""} />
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
    <div className="km-page-instance space-y-5">
      <InstanceTopBar nodes={nodes} currentUuid={node.uuid} />

      <InstanceHeroCard node={node} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <LoadChart
            data={chartRecords}
            realtimeLoading={recentLoading}
            onRealtimeActiveChange={handleChartRealtimeChange}
          />
        </div>

        <InstanceSidebar
          node={node}
          cnyRates={cnyRates}
          peak24h={peak24h}
          className="min-w-0 xl:col-span-4"
        />
      </div>
    </div>
  );
}
