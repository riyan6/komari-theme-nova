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

const buildEvenTicks = (top: number, intervals: number): number[] => {
  const step = top / intervals;
  return Array.from({ length: intervals + 1 }, (_, index) =>
    index === intervals ? top : Number((step * index).toPrecision(12)),
  );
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
        ticks: buildEvenTicks(niceMax, 5),
      };
    }
    return { domain: [0, 100] as [number, number], ticks: buildEvenTicks(100, 5) };
  }

  if (axis.kind === "milliseconds") {
    const niceMax = niceCeil125(maximum, 20);
    return {
      domain: [0, niceMax] as [number, number],
      ticks: buildEvenTicks(niceMax, 5),
    };
  }

  if (options?.compactY || axis.kind === "count") {
    const target = maximum > 0 ? maximum * 1.12 : 5;
    const rawStep = Math.max(1, target / 5);
    const exp = Math.floor(Math.log10(rawStep));
    const base = 10 ** exp;
    const norm = rawStep / base;
    const stepFactor =
      norm <= 1 + 1e-9
        ? 1
        : norm <= 2 + 1e-9
          ? 2
          : norm <= 2.5 + 1e-9 && base >= 10
            ? 2.5
            : norm <= 4 + 1e-9
              ? 4
              : norm <= 5 + 1e-9
                ? 5
                : 10;
    const step = Math.max(1, Math.round(stepFactor * base));
    const top = step * 5;
    return {
      domain: [0, top] as [number, number],
      ticks: buildEvenTicks(top, 5),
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
    const niceScaled = niceCeil125(scaled, unitIndex === 0 ? 5 : 1);
    const niceMax = niceScaled * 1024 ** unitIndex;
    const intervals = niceScaled === 1 || niceScaled === 2 ? 4 : 5;
    return {
      domain: [0, niceMax] as [number, number],
      ticks: buildEvenTicks(niceMax, intervals),
    };
  }

  const niceMax = niceCeil125(maximum, 1);
  return {
    domain: [0, niceMax] as [number, number],
    ticks: buildEvenTicks(niceMax, 5),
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
