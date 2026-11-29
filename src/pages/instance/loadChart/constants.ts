import { PING_LATENCY_METRIC } from "@/utils/metricSeries";
import type { Aggregation, DashboardChart } from "./types";

export const MAX_REALTIME_POINTS = 30 * 5;
export const HISTORY_MAX_POINTS = 700;
export const DASHBOARD_TEMPLATE_KEY = "chartDashboardTemplate";

export const AGGREGATIONS: Array<{ value: Aggregation; labelKey: string }> = [
  { value: "avg", labelKey: "chart.avg" },
  { value: "min", labelKey: "chart.sampling.min" },
  { value: "max", labelKey: "chart.sampling.max" },
  { value: "first", labelKey: "chart.sampling.first" },
  { value: "last", labelKey: "chart.sampling.last" },
  { value: "stddev", labelKey: "chart.sampling.stddev" },
  { value: "p70", labelKey: "chart.sampling.p70" },
  { value: "p95", labelKey: "chart.sampling.p95" },
  { value: "p99", labelKey: "chart.sampling.p99" },
];

export const DEFAULT_DASHBOARD: DashboardChart[] = [
  {
    id: "cpu",
    title: "CPU",
    metrics: ["cpu.usage", "load.average"],
    size: "small",
  },
  {
    id: "memory",
    title: "Memory",
    metrics: ["memory.used", "swap.used"],
    size: "small",
  },
  {
    id: "disk",
    title: "Disk",
    metrics: ["disk.used"],
    size: "small",
  },
  {
    id: "network",
    title: "Network",
    metrics: [
      "net.in.rate",
      "net.out.rate",
      "net.total.down",
      "net.total.up",
    ],
    size: "large",
  },
  {
    id: "ping",
    title: "Latency",
    metrics: [PING_LATENCY_METRIC],
    size: "large",
  },
];
