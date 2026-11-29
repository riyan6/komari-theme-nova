import { useEffect, useMemo, useRef, useState } from "react";
import { useRPC2Call } from "@/contexts/RPC2Context";
import type { SignalBucket } from "@/components/koumei";
import type { ProbeNode } from "@/lib/noise-types";
import {
  LOSS_NOTICE,
  assignPingSeriesColors,
  getRegionColor,
} from "@/lib/koumei-tokens";
import {
  buildSignalBuckets,
  extractPingSeriesTargets,
} from "@/lib/koumei-ping";
import { toCnyAmount } from "@/utils/currency";
import type { PublicPingTask, QueryMetricsResponse } from "@/types/metrics";
import {
  PING_LATENCY_METRIC,
  PING_LOSS_METRIC,
  comparePingTaskOrder,
  normalizeMetricSeriesList,
  pingTaskName,
  toPingTaskMap,
} from "@/utils/metricSeries";

export const UNGROUPED_KEY = "__ungrouped__";

export interface RegionStatItem {
  code: string;
  count: number;
  color: string;
}

export interface GroupStatItem {
  key: string;
  name: string;
  count: number;
  isUngrouped: boolean;
}

export interface FleetMetricsSummary {
  onlineCount: number;
  offlineCount: number;
  totalCount: number;
  expiringCount: number;
  highLoadCount: number;
  speedDown: number;
  speedUp: number;
  trafficDown: number;
  trafficUp: number;
  totalTraffic: number;
  memUsed: number;
  memTotal: number;
  diskUsed: number;
  diskTotal: number;
  monthlyCost: number;
  yearlyCost: number;
  remainingValue: number;
  regionStats: RegionStatItem[];
  groupStats: GroupStatItem[];
  downSeries: Array<{ time: number; value: number }>;
  upSeries: Array<{ time: number; value: number }>;
}

export function isNodeHighLoad(node: ProbeNode): boolean {
  if (!node.online) return false;
  return (
    node.cpu >= 70 ||
    node.mem >= 70 ||
    node.disk >= 85 ||
    (node.cores > 0 && node.load1 > node.cores * 1.2)
  );
}

export function isNodeExpiringSoon(node: ProbeNode): boolean {
  return node.daysLeft !== null && node.daysLeft > 0 && node.daysLeft <= 30;
}

export function useFleetMetrics(
  nodes: ProbeNode[],
  cnyRates: Record<string, number>,
): FleetMetricsSummary {
  const [speedHistory, setSpeedHistory] = useState<
    Array<{ time: number; down: number; up: number }>
  >([]);
  const lastAppendMsRef = useRef<number>(0);

  const summary = useMemo(() => {
    let onlineCount = 0;
    let offlineCount = 0;
    let expiringCount = 0;
    let highLoadCount = 0;
    let speedDown = 0;
    let speedUp = 0;
    let trafficDown = 0;
    let trafficUp = 0;
    let memUsed = 0;
    let memTotal = 0;
    let diskUsed = 0;
    let diskTotal = 0;
    let monthlyCost = 0;
    let yearlyCost = 0;
    let remainingValue = 0;
    const regionCountMap = new Map<string, number>();
    const groupCountMap = new Map<string, number>();

    for (const node of nodes) {
      if (node.online) {
        onlineCount += 1;
        speedDown += node.downBytes;
        speedUp += node.upBytes;
        memUsed += node.memUsed;
        diskUsed += node.diskUsed;
        if (isNodeHighLoad(node)) highLoadCount += 1;
      } else {
        offlineCount += 1;
      }

      if (isNodeExpiringSoon(node)) expiringCount += 1;

      trafficDown += node.totalDown;
      trafficUp += node.totalUp;
      memTotal += node.memTotal;
      diskTotal += node.diskTotal;

      const priceCny = toCnyAmount(node.price, node.currency, cnyRates);
      if (priceCny > 0 && node.billingCycle > 0) {
        monthlyCost += priceCny * (30 / node.billingCycle);
        yearlyCost += priceCny * (365 / node.billingCycle);
        if (node.daysLeft !== null && node.daysLeft > 0) {
          remainingValue +=
            priceCny * Math.min(1, node.daysLeft / node.billingCycle);
        }
      }

      const code = node.region.trim().toUpperCase() || "UN";
      regionCountMap.set(code, (regionCountMap.get(code) ?? 0) + 1);

      const rawGroup = node.group.trim();
      const groupKey = rawGroup || UNGROUPED_KEY;
      groupCountMap.set(groupKey, (groupCountMap.get(groupKey) ?? 0) + 1);
    }

    const regionStats: RegionStatItem[] = Array.from(regionCountMap.entries())
      .map(([code, count]) => ({
        code,
        count,
        color: getRegionColor(code),
      }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.code.localeCompare(b.code);
      });

    const ungroupedCount = groupCountMap.get(UNGROUPED_KEY) ?? 0;
    const namedGroups: GroupStatItem[] = Array.from(groupCountMap.entries())
      .filter(([key]) => key !== UNGROUPED_KEY)
      .map(([name, count]) => ({
        key: name,
        name,
        count,
        isUngrouped: false,
      }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name);
      });

    const groupStats: GroupStatItem[] =
      namedGroups.length > 0 && ungroupedCount > 0
        ? [
            ...namedGroups,
            {
              key: UNGROUPED_KEY,
              name: "",
              count: ungroupedCount,
              isUngrouped: true,
            },
          ]
        : namedGroups;

    return {
      onlineCount,
      offlineCount,
      totalCount: nodes.length,
      expiringCount,
      highLoadCount,
      speedDown,
      speedUp,
      trafficDown,
      trafficUp,
      totalTraffic: trafficDown + trafficUp,
      memUsed,
      memTotal,
      diskUsed,
      diskTotal,
      monthlyCost,
      yearlyCost,
      remainingValue,
      regionStats,
      groupStats,
    };
  }, [nodes, cnyRates]);

  useEffect(() => {
    if (nodes.length === 0) return;
    const now = Date.now();
    if (
      lastAppendMsRef.current > 0 &&
      now - lastAppendMsRef.current < 1500
    ) {
      return;
    }
    lastAppendMsRef.current = now;

    setSpeedHistory((prev) => {
      const base =
        prev.length === 0
          ? [
              { time: now - 4000, down: summary.speedDown, up: summary.speedUp },
              { time: now - 2000, down: summary.speedDown, up: summary.speedUp },
            ]
          : prev;
      const next = [
        ...base,
        { time: now, down: summary.speedDown, up: summary.speedUp },
      ];
      return next.filter((pt) => now - pt.time <= 62_000).slice(-35);
    });
  }, [nodes.length, summary.speedDown, summary.speedUp]);

  const downSeries = useMemo(
    () => speedHistory.map((pt) => ({ time: pt.time, value: pt.down })),
    [speedHistory],
  );
  const upSeries = useMemo(
    () => speedHistory.map((pt) => ({ time: pt.time, value: pt.up })),
    [speedHistory],
  );

  return {
    ...summary,
    downSeries,
    upSeries,
  };
}

export interface NodePingTargetPreview {
  taskId: string;
  name: string;
  color: string;
  avgMs: number | null;
  p50Ms: number | null;
  latestMs: number | null;
  lossPercent: number | null;
  buckets20: SignalBucket[];
  buckets16: SignalBucket[];
}

export interface NodePingPreview {
  targets: NodePingTargetPreview[];
  worstTarget: NodePingTargetPreview | null;
  hasLoss: boolean;
}

const TASKS_CACHE_TTL_MS = 5 * 60_000;
const NODE_PING_CACHE_TTL_MS = 60_000;
const PING_CONCURRENCY = 3;

let cachedTasks: { fetchedAt: number; tasks: PublicPingTask[] } | null = null;
let tasksInFlight: Promise<PublicPingTask[]> | null = null;

const nodePingCache = new Map<
  string,
  { fetchedAt: number; preview: NodePingPreview | null }
>();
const nodePingInFlight = new Map<string, Promise<NodePingPreview | null>>();

export function useFleetPingPreview(
  nodes: ProbeNode[],
): ReadonlyMap<string, NodePingPreview> {
  const { call } = useRPC2Call();
  const [revision, setRevision] = useState(0);

  const onlineUuidsKey = useMemo(
    () =>
      nodes
        .filter((n) => n.online)
        .map((n) => n.uuid)
        .sort()
        .join(","),
    [nodes],
  );

  useEffect(() => {
    const onlineUuids = onlineUuidsKey ? onlineUuidsKey.split(",") : [];
    if (onlineUuids.length === 0) return;

    let cancelled = false;

    const loadAll = async () => {
      let tasks: PublicPingTask[] = [];
      const now = Date.now();
      if (cachedTasks && now - cachedTasks.fetchedAt < TASKS_CACHE_TTL_MS) {
        tasks = cachedTasks.tasks;
      } else {
        if (!tasksInFlight) {
          tasksInFlight = call<unknown, PublicPingTask[]>(
            "public:getPublicPingTasks",
          )
            .then((items) => {
              const list = Array.isArray(items) ? items : [];
              cachedTasks = { fetchedAt: Date.now(), tasks: list };
              return list;
            })
            .catch(() => [])
            .finally(() => {
              tasksInFlight = null;
            });
        }
        tasks = await tasksInFlight;
      }

      if (cancelled || tasks.length === 0) return;

      const taskMap = toPingTaskMap(tasks);
      const restricted = tasks.every(
        (task) => Array.isArray(task.clients) && task.clients.length > 0,
      );
      const eligibleClientSet = new Set<string>();
      if (restricted) {
        for (const task of tasks) {
          for (const id of task.clients ?? []) eligibleClientSet.add(id);
        }
      }

      const queue = onlineUuids.filter((uuid) => {
        if (restricted && !eligibleClientSet.has(uuid)) return false;
        const entry = nodePingCache.get(uuid);
        return !entry || Date.now() - entry.fetchedAt >= NODE_PING_CACHE_TTL_MS;
      });

      if (queue.length === 0) return;

      let cursor = 0;
      const runWorker = async () => {
        while (!cancelled) {
          const index = cursor;
          cursor += 1;
          if (index >= queue.length) break;
          const uuid = queue[index];

          let promise = nodePingInFlight.get(uuid);
          if (!promise) {
            promise = call<Record<string, unknown>, QueryMetricsResponse>(
              "public:queryMetrics",
              {
                metric_keys: [PING_LATENCY_METRIC, PING_LOSS_METRIC],
                entity_id: uuid,
                hours: 1,
                max_points: 48,
                aggregation: "avg",
                fill_empty: true,
              },
              { timeout: 15000 },
            )
              .then((res): NodePingPreview | null => {
                const normalized = normalizeMetricSeriesList(res?.series);
                const computed = extractPingSeriesTargets(normalized, 20);
                if (computed.length === 0) return null;

                const sorted = [...computed].sort((a, b) =>
                  comparePingTaskOrder(a.tags, b.tags, taskMap),
                );
                const sortedNames = sorted.map((target) =>
                  pingTaskName(target.taskId, taskMap, (id) => `#${id}`),
                );
                const assignedColors = assignPingSeriesColors(sortedNames);

                const topTargets = sorted.slice(0, 3).map((target, idx) => {
                  const name = sortedNames[idx];
                  const minTime =
                    target.samples.length > 0
                      ? Math.min(...target.samples.map((s) => s.time))
                      : Date.now() - 3_600_000;
                  const maxTime =
                    target.samples.length > 0
                      ? Math.max(...target.samples.map((s) => s.time))
                      : Date.now();
                  return {
                    taskId: target.taskId,
                    name,
                    color: assignedColors[idx],
                    avgMs: target.avgMs,
                    p50Ms: target.p50Ms,
                    latestMs: target.latestMs,
                    lossPercent: target.lossPercent,
                    buckets20: target.buckets,
                    buckets16: buildSignalBuckets(
                      target.samples,
                      minTime,
                      maxTime,
                      16,
                    ),
                  };
                });

                if (topTargets.length === 0) return null;
                const worstTarget = [...topTargets].sort((a, b) => {
                  const lossDiff = (b.lossPercent ?? 0) - (a.lossPercent ?? 0);
                  if (Math.abs(lossDiff) > 0.01) return lossDiff;
                  return (b.avgMs ?? -1) - (a.avgMs ?? -1);
                })[0];

                const hasLoss = sorted.some(
                  (item) => (item.lossPercent ?? 0) >= LOSS_NOTICE,
                );

                return {
                  targets: topTargets,
                  worstTarget,
                  hasLoss,
                };
              })
              .catch(() => null)
              .then((preview) => {
                nodePingCache.set(uuid, { fetchedAt: Date.now(), preview });
                return preview;
              })
              .finally(() => {
                nodePingInFlight.delete(uuid);
              });
            nodePingInFlight.set(uuid, promise);
          }

          await promise;
          if (!cancelled) {
            setRevision((r) => r + 1);
          }
        }
      };

      const workerCount = Math.min(PING_CONCURRENCY, queue.length);
      await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
    };

    void loadAll();
    return () => {
      cancelled = true;
    };
  }, [call, onlineUuidsKey]);

  return useMemo(() => {
    void revision;
    const map = new Map<string, NodePingPreview>();
    for (const node of nodes) {
      if (!node.online) continue;
      const entry = nodePingCache.get(node.uuid);
      if (entry?.preview && entry.preview.targets.length > 0) {
        map.set(node.uuid, entry.preview);
      }
    }
    return map;
  }, [nodes, revision]);
}
