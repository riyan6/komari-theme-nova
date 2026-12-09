import { useEffect, useMemo, useState } from "react";
import { useRPC2Call } from "@/contexts/RPC2Context";
import type {
  MetricSeries,
  PingMetricStat,
  PingMetricStatsResponse,
  QueryMetricsResponse,
} from "@/types/metrics";
import {
  PING_LATENCY_METRIC,
  PING_LOSS_METRIC,
  isPingMetric,
  normalizeMetricSeriesList,
  toPingMetricStatMap,
} from "@/utils/metricSeries";
import { hasRealtimeSource } from "./catalog";
import { HISTORY_MAX_POINTS } from "./constants";
import type { Aggregation, DashboardChart } from "./types";

const EMPTY_SERIES: MetricSeries[] = [];
const EMPTY_KEYS: string[] = [];

/**
 * 历史指标查询（public:queryMetrics）与延迟统计（public:getPingMetricStats）。
 * 实时模式下能从 recent 记录取值的指标不查历史。
 */
export function useMetricQueries({
  uuid,
  charts,
  isRealtime,
  hours,
  aggregation,
}: {
  uuid: string | undefined;
  charts: DashboardChart[];
  isRealtime: boolean;
  hours: number;
  aggregation: Aggregation;
}) {
  const { call } = useRPC2Call();
  const [pingStats, setPingStats] = useState<{
    requestKey: string;
    stats: PingMetricStat[];
  } | null>(null);
  const [metricSeries, setMetricSeries] = useState<MetricSeries[]>(EMPTY_SERIES);
  // 切换节点或时间范围时，只展示匹配当前请求的数据。
  const [loadedMetricRequest, setLoadedMetricRequest] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rawMetricKeys = charts.flatMap((chart) =>
    chart.metrics.filter((metricKey) => {
      if (!isRealtime) return true;
      return !hasRealtimeSource(metricKey);
    }),
  );
  if (rawMetricKeys.includes(PING_LATENCY_METRIC)) {
    rawMetricKeys.push(PING_LOSS_METRIC);
  }
  const metricKeysSignature = Array.from(new Set(rawMetricKeys))
    .sort()
    .join("\0");
  const metricKeys = useMemo(
    () => (metricKeysSignature ? metricKeysSignature.split("\0") : EMPTY_KEYS),
    [metricKeysSignature],
  );

  const metricRequestKey = JSON.stringify([uuid, metricKeys, hours, aggregation]);
  const metricsLoading =
    !!uuid && metricKeys.length > 0 && loadedMetricRequest !== metricRequestKey;

  useEffect(() => {
    if (!uuid || metricKeys.length === 0) {
      setMetricSeries(EMPTY_SERIES);
      setError(null);
      return;
    }

    let active = true;
    setError(null);

    call<Record<string, unknown>, QueryMetricsResponse>(
      "public:queryMetrics",
      {
        metric_keys: metricKeys,
        entity_id: uuid,
        hours,
        max_points: HISTORY_MAX_POINTS,
        aggregation,
        fill_empty: true,
      },
      { timeout: 30000 },
    )
      .then((result) => {
        if (!active) return;
        setMetricSeries(normalizeMetricSeriesList(result?.series));
        setLoadedMetricRequest(metricRequestKey);
      })
      .catch((err) => {
        if (!active) return;
        setMetricSeries(EMPTY_SERIES);
        setError(err?.message || "Error");
        setLoadedMetricRequest(metricRequestKey);
      });

    return () => {
      active = false;
    };
  }, [
    aggregation,
    call,
    hours,
    metricKeys,
    metricRequestKey,
    uuid,
  ]);

  useEffect(() => {
    if (!uuid || !metricKeys.some(isPingMetric)) {
      setPingStats(null);
      return;
    }

    let active = true;
    call<Record<string, unknown>, PingMetricStatsResponse>(
      "public:getPingMetricStats",
      {
        entity_id: uuid,
        hours,
        max_points: HISTORY_MAX_POINTS,
      },
      { timeout: 30000 },
    )
      .then((result) => {
        if (!active) return;
        setPingStats({
          requestKey: metricRequestKey,
          stats: Array.isArray(result?.stats) ? result.stats : [],
        });
      })
      .catch(() => {
        if (active) setPingStats(null);
      });

    return () => {
      active = false;
    };
  }, [
    call,
    hours,
    metricKeys,
    metricRequestKey,
    uuid,
  ]);

  const pingStatsMap = useMemo(
    () => toPingMetricStatMap(
      pingStats?.requestKey === metricRequestKey ? pingStats.stats : [],
    ),
    [metricRequestKey, pingStats],
  );

  return {
    metricSeries: loadedMetricRequest === metricRequestKey ? metricSeries : EMPTY_SERIES,
    metricKeys,
    metricsLoading,
    error,
    pingStatsMap,
  };
}
