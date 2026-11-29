import { isLoss, isPingMetric } from "@/utils/metricSeries";
import type { ChartView } from "./series";
import type { ChartAxis, MetricKind } from "./types";

export const niceCeil125 = (value: number, min = 1): number => {
  const target = Math.max(value, min);
  const exp = Math.floor(Math.log10(target));
  const base = 10 ** exp;
  const normalized = target / base;
  const factor =
    normalized <= 1 + 1e-9
      ? 1
      : normalized <= 2 + 1e-9
        ? 2
        : normalized <= 5 + 1e-9
          ? 5
          : 10;
  return factor * base;
};

export const valuesForAxis = (
  view: ChartView,
  axis: ChartAxis,
  visibleKeys?: ReadonlySet<string>,
) => {
  const series = view.series.filter(
    (item) =>
      item.yAxisId === axis.id &&
      (!visibleKeys || visibleKeys.has(item.stableKey)),
  );
  const values: number[] = [];
  for (const row of view.rows) {
    for (const item of series) {
      const value = row[item.dataKey];
      if (typeof value === "number" && Number.isFinite(value)) {
        if (
          (axis.kind === "milliseconds" || isPingMetric(item.metricKey)) &&
          isLoss(value)
        ) {
          continue;
        }
        values.push(value);
      }
    }
  }
  return values;
};

export const computeAxisDomain = (
  view: ChartView,
  axis: ChartAxis,
  options?: {
    isCpu?: boolean;
    compactY?: boolean;
    visibleKeys?: ReadonlySet<string>;
  },
) => {
  const values = valuesForAxis(view, axis, options?.visibleKeys);
  const maximum = values.length > 0 ? Math.max(0, ...values) : 0;

  if (axis.kind === "percent") {
    if (options?.isCpu) {
      const niceMax = Math.min(100, Math.max(10, niceCeil125(maximum, 10)));
      return {
        domain: [0, niceMax] as [number, number],
        ticks: [0, niceMax / 2, niceMax],
      };
    }
    return { domain: [0, 100] as [number, number], ticks: [0, 50, 100] };
  }

  if (axis.kind === "milliseconds") {
    const niceMax = niceCeil125(maximum, 20);
    return {
      domain: [0, niceMax] as [number, number],
      ticks: [0, niceMax / 2, niceMax],
    };
  }

  if (options?.compactY || axis.kind === "count") {
    let top: number;
    if (maximum <= 10) {
      top = Math.max(2, Math.ceil(maximum / 2) * 2);
    } else if (maximum <= 100) {
      top = Math.ceil(maximum / 10) * 10;
    } else {
      const step = niceCeil125(maximum / 2, 10);
      top = step * 2;
    }
    return {
      domain: [0, top] as [number, number],
      ticks: [0, Math.round(top / 2), top],
    };
  }

  if (axis.kind === "bytes" || axis.kind === "bytesPerSecond") {
    const unitsMax = 5;
    let unitIndex = 0;
    let scaled = maximum;
    while (scaled >= 1024 && unitIndex < unitsMax) {
      scaled /= 1024;
      unitIndex += 1;
    }
    const niceScaled = niceCeil125(scaled, 1);
    const niceMax = niceScaled * 1024 ** unitIndex;
    return {
      domain: [0, niceMax] as [number, number],
      ticks: [0, niceMax / 2, niceMax],
    };
  }

  const niceMax = niceCeil125(maximum, 1);
  return {
    domain: [0, niceMax] as [number, number],
    ticks: [0, niceMax / 2, niceMax],
  };
};

const formatCleanByteAxis = (bytes: number, perSecond: boolean) => {
  const suffix = perSecond ? "/s" : "";
  if (!Number.isFinite(bytes) || bytes <= 0) return `0 B${suffix}`;
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  const cleanNum = Number(size.toFixed(1));
  return `${cleanNum} ${units[unitIndex]}${suffix}`;
};

export const formatChartAxisTick = (value: number, kind: MetricKind): string => {
  if (!Number.isFinite(value)) return "";
  switch (kind) {
    case "percent":
      return `${Math.round(value)}%`;
    case "count":
      return `${Math.round(value)}`;
    case "milliseconds":
      return `${Math.round(value)} ms`;
    case "bytes":
      return formatCleanByteAxis(value, false);
    case "bytesPerSecond":
      return formatCleanByteAxis(value, true);
    case "temperature":
      return `${Number(value.toFixed(1))}°C`;
    case "load":
      return `${Number(value.toFixed(2))}`;
    default:
      return `${Number(value.toFixed(2))}`;
  }
};

// Keep room for half of the longest time label at the right edge of the SVG.
export const TIME_AXIS_END_MARGIN = 44;

export const xTicksForRows = (rows: ChartView["rows"], maxTicks: number) => {
  const times = rows.map((row) => String(row.time));
  if (times.length <= 1) return times;
  const count = Math.min(maxTicks, times.length);
  const step = (times.length - 1) / (count - 1);
  return Array.from(
    new Set(
      Array.from({ length: count }, (_, index) => times[Math.round(index * step)]),
    ),
  );
};
