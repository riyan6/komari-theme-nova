import type { SignalBucket } from "@/components/koumei";
import type { MetricPoint, MetricSeries, PingMetricStat } from "@/types/metrics";
import {
  PING_LATENCY_METRIC,
  PING_LOSS_METRIC,
  isLoss,
  metricTags,
  metricTagsKey,
  pingMetricStatKey,
  pingTaskId,
} from "@/utils/metricSeries";

export const isFiniteNum = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export interface PingSamplePoint {
  time: number;
  value: number | null;
}

export interface ComputedPingTarget {
  taskId: string;
  tagKey: string;
  tags: Record<string, string> | undefined;
  minMs: number | null;
  avgMs: number | null;
  maxMs: number | null;
  p50Ms: number | null;
  jitterMs: number | null;
  lossPercent: number | null;
  latestMs: number | null;
  samples: PingSamplePoint[];
  buckets: SignalBucket[];
  lossBands: Array<{ startIso: string; endIso: string }>;
}

export function computeMedian(values: readonly number[]): number | null {
  const valid = values
    .filter((v) => Number.isFinite(v) && v > 0)
    .sort((a, b) => a - b);
  if (valid.length === 0) return null;
  const mid = Math.floor(valid.length / 2);
  return valid.length % 2 === 1
    ? valid[mid]
    : (valid[mid - 1] + valid[mid]) / 2;
}

export function buildSignalBuckets(
  samples: readonly PingSamplePoint[],
  startMs: number,
  endMs: number,
  bucketCount: number,
): SignalBucket[] {
  if (bucketCount <= 0) return [];
  const safeEnd = endMs > startMs ? endMs : startMs + 60_000;
  const span = safeEnd - startMs;

  return Array.from({ length: bucketCount }, (_, index) => {
    const bucketStart = startMs + (span * index) / bucketCount;
    const bucketEnd = startMs + (span * (index + 1)) / bucketCount;
    let total = 0;
    let lost = 0;
    const valid: number[] = [];

    for (const sample of samples) {
      const inBucket =
        index === bucketCount - 1
          ? sample.time >= bucketStart && sample.time <= safeEnd
          : sample.time >= bucketStart && sample.time < bucketEnd;
      if (!inBucket) continue;
      total += 1;
      if (isLoss(sample)) {
        lost += 1;
      } else if (isFiniteNum(sample.value)) {
        valid.push(sample.value);
      }
    }

    const avgMs =
      valid.length > 0
        ? valid.reduce((sum, val) => sum + val, 0) / valid.length
        : null;
    const lossPercent = total > 0 ? (lost / total) * 100 : null;

    return {
      start: bucketStart,
      end: bucketEnd,
      avgMs,
      lossPercent,
      hasData: total > 0,
    };
  });
}

export function extractPingSeriesTargets(
  metricSeries: readonly MetricSeries[],
  bucketCount: number,
  pingStatsMap?: ReadonlyMap<string, PingMetricStat>,
  uuid?: string,
): ComputedPingTarget[] {
  const latencyList = metricSeries.filter(
    (s) => s.metric_key === PING_LATENCY_METRIC,
  );
  if (latencyList.length === 0) return [];

  const pingLossByTagKey = new Map<string, Map<string, MetricPoint>>();
  for (const series of metricSeries) {
    if (series.metric_key !== PING_LOSS_METRIC) continue;
    const key = metricTagsKey(metricTags(series));
    const map = pingLossByTagKey.get(key) ?? new Map<string, MetricPoint>();
    for (const pt of series.points ?? []) {
      map.set(new Date(pt.time).toISOString(), pt);
    }
    pingLossByTagKey.set(key, map);
  }

  let globalMinMs = Number.POSITIVE_INFINITY;
  let globalMaxMs = Number.NEGATIVE_INFINITY;

  const intermediate = latencyList.map((series) => {
    const tags = metricTags(series);
    const tagKey = metricTagsKey(tags);
    const taskId = pingTaskId(tags) ?? tagKey;
    const points = series.points ?? [];
    const hasPointCounts = points.some(
      (pt) => typeof pt.count === "number" && pt.count > 0,
    );
    const lossMap = pingLossByTagKey.get(tagKey);

    const samples: PingSamplePoint[] = [];
    const rowValues: Array<{ timeIso: string; value: number | null; lost: boolean }> = [];

    for (const pt of points) {
      const timeMs = new Date(pt.time).getTime();
      if (!Number.isFinite(timeMs)) continue;
      const timeIso = new Date(timeMs).toISOString();
      const rawValue = isFiniteNum(pt.value) ? pt.value : null;
      const lossPoint = lossMap?.get(timeIso);
      const rawCount = pt.count ?? lossPoint?.count;

      if (
        hasPointCounts &&
        (!rawCount || rawCount <= 0) &&
        rawValue === null &&
        (lossPoint?.value === null || lossPoint?.value === undefined)
      ) {
        continue;
      }

      globalMinMs = Math.min(globalMinMs, timeMs);
      globalMaxMs = Math.max(globalMaxMs, timeMs);

      const count = typeof rawCount === "number" && rawCount > 0 ? rawCount : 1;
      const lossRatio =
        lossPoint && isFiniteNum(lossPoint.value)
          ? Math.min(1, Math.max(0, lossPoint.value))
          : isLoss(rawValue)
            ? 1
            : 0;
      const lostCount = Math.min(
        count,
        Math.max(0, Math.round(lossRatio * count)),
      );
      const validCount = count - lostCount;
      const validValue = isLoss(rawValue) ? null : rawValue;

      for (let i = 0; i < validCount; i += 1) {
        samples.push({ time: timeMs, value: validValue });
      }
      for (let i = 0; i < lostCount; i += 1) {
        samples.push({ time: timeMs, value: null });
      }

      rowValues.push({
        timeIso,
        value: lostCount >= count || isLoss(rawValue) ? null : rawValue,
        lost: lostCount > 0 || isLoss(rawValue),
      });
    }

    return {
      taskId,
      tagKey,
      tags,
      samples,
      rowValues,
    };
  });

  if (!Number.isFinite(globalMinMs) || !Number.isFinite(globalMaxMs)) {
    return [];
  }
  if (globalMaxMs <= globalMinMs) {
    globalMaxMs = globalMinMs + 60_000;
  }

  return intermediate
    .filter((entry) => entry.samples.length > 0)
    .map((entry) => {
      const stat =
        uuid && entry.taskId
          ? pingStatsMap?.get(pingMetricStatKey(uuid, entry.taskId))
          : undefined;

      let totalLost = 0;
      const validSamples: number[] = [];
      for (const s of entry.samples) {
        if (isLoss(s)) totalLost += 1;
        else if (isFiniteNum(s.value)) validSamples.push(s.value);
      }

      const validRowNums = entry.rowValues
        .map((r) => r.value)
        .filter((v): v is number => v !== null && !isLoss(v));

      let fallbackMin: number | null = null;
      let fallbackMax: number | null = null;
      for (const val of validSamples) {
        if (fallbackMin === null || val < fallbackMin) fallbackMin = val;
        if (fallbackMax === null || val > fallbackMax) fallbackMax = val;
      }

      const fallbackAvg =
        validSamples.length > 0
          ? validSamples.reduce((a, b) => a + b, 0) / validSamples.length
          : null;
      const fallbackJitter =
        validRowNums.length > 1
          ? validRowNums
              .slice(1)
              .reduce(
                (sum, val, idx) => sum + Math.abs(val - validRowNums[idx]),
                0,
              ) /
            (validRowNums.length - 1)
          : null;
      const fallbackLast =
        validRowNums.length > 0 ? validRowNums[validRowNums.length - 1] : null;
      const lossPercent =
        entry.samples.length > 0
          ? (totalLost / entry.samples.length) * 100
          : null;

      const minMs =
        !isLoss(stat?.min) && isFiniteNum(stat?.min) ? stat.min : fallbackMin;
      const avgMs =
        !isLoss(stat?.avg) && isFiniteNum(stat?.avg) ? stat.avg : fallbackAvg;
      const maxMs =
        !isLoss(stat?.max) && isFiniteNum(stat?.max) ? stat.max : fallbackMax;
      const fallbackP50 = computeMedian(validSamples);
      const p50Ms =
        !isLoss(stat?.p50) && isFiniteNum(stat?.p50) ? stat.p50 : fallbackP50;
      const latestMs =
        !isLoss(stat?.latest) && isFiniteNum(stat?.latest)
          ? stat.latest
          : fallbackLast;

      // Collapse consecutive lost rows into ReferenceArea intervals
      const lossBands: Array<{ startIso: string; endIso: string }> = [];
      let bandStart: string | null = null;
      let bandEnd: string | null = null;
      for (const row of entry.rowValues) {
        if (row.lost) {
          if (bandStart === null) bandStart = row.timeIso;
          bandEnd = row.timeIso;
        } else if (bandStart !== null && bandEnd !== null) {
          lossBands.push({ startIso: bandStart, endIso: bandEnd });
          bandStart = null;
          bandEnd = null;
        }
      }
      if (bandStart !== null && bandEnd !== null) {
        lossBands.push({ startIso: bandStart, endIso: bandEnd });
      }

      return {
        taskId: entry.taskId,
        tagKey: entry.tagKey,
        tags: entry.tags,
        minMs,
        avgMs,
        maxMs,
        p50Ms,
        jitterMs: fallbackJitter,
        lossPercent,
        latestMs,
        samples: entry.samples,
        buckets: buildSignalBuckets(
          entry.samples,
          globalMinMs,
          globalMaxMs,
          bucketCount,
        ),
        lossBands,
      };
    });
}
