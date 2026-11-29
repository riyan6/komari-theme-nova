import type { TFn, TimeView } from "./types";

export type TimeRangeMode = "perf" | "latency";

export const buildTimeViews = (t: TFn, mode: TimeRangeMode): TimeView[] => [
  mode === "perf"
    ? { key: "real-time", label: t("common.real_time") }
    : { key: "1h", label: t("chart.hours", { count: 1 }), hours: 1 },
  ...[3, 6, 12].map((hours) => ({
    key: `${hours}h`,
    label: t("chart.hours", { count: hours }),
    hours,
  })),
  ...[1, 2].map((days) => ({
    key: `${days}d`,
    label: t("chart.days", { count: days }),
    hours: days * 24,
  })),
];
