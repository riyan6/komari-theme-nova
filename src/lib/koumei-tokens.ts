export const AURORA_ENABLED = true;

export const LOSS_NOTICE = 2;
export const LOSS_ALERT = 5;

export type MetricColorKey =
  | "cpu"
  | "mem"
  | "swap"
  | "disk"
  | "traffic"
  | "down"
  | "up"
  | "load"
  | "price"
  | "warn"
  | "danger"
  | "ok";

export const METRIC_COLOR_KEYS: readonly MetricColorKey[] = [
  "cpu",
  "mem",
  "swap",
  "disk",
  "traffic",
  "down",
  "up",
  "load",
  "price",
  "warn",
  "danger",
  "ok",
] as const;

export interface MetricCssVars {
  main: string;
  soft: string;
  strong: string;
}

export const METRIC_CSS_VARS: Record<MetricColorKey, MetricCssVars> = {
  cpu: {
    main: "var(--c-cpu)",
    soft: "var(--c-cpu-50)",
    strong: "var(--c-cpu-600)",
  },
  mem: {
    main: "var(--c-mem)",
    soft: "var(--c-mem-50)",
    strong: "var(--c-mem-600)",
  },
  swap: {
    main: "var(--c-swap)",
    soft: "var(--c-swap-50)",
    strong: "var(--c-swap-600)",
  },
  disk: {
    main: "var(--c-disk)",
    soft: "var(--c-disk-50)",
    strong: "var(--c-disk-600)",
  },
  traffic: {
    main: "var(--c-traffic)",
    soft: "var(--c-traffic-50)",
    strong: "var(--c-traffic-600)",
  },
  down: {
    main: "var(--c-down)",
    soft: "var(--c-down-50)",
    strong: "var(--c-down-600)",
  },
  up: {
    main: "var(--c-up)",
    soft: "var(--c-up-50)",
    strong: "var(--c-up-600)",
  },
  load: {
    main: "var(--c-load)",
    soft: "var(--c-load-50)",
    strong: "var(--c-load-600)",
  },
  price: {
    main: "var(--c-price)",
    soft: "var(--c-price-50)",
    strong: "var(--c-price-600)",
  },
  warn: {
    main: "var(--c-warn)",
    soft: "var(--c-warn-50)",
    strong: "var(--c-warn-600)",
  },
  danger: {
    main: "var(--c-danger)",
    soft: "var(--c-danger-50)",
    strong: "var(--c-danger-600)",
  },
  ok: {
    main: "var(--c-ok)",
    soft: "var(--c-ok-50)",
    strong: "var(--c-ok-600)",
  },
};

export function resolveThresholdColor(
  value: number,
  baseKey: MetricColorKey,
  disableThresholds = false,
): MetricColorKey {
  if (disableThresholds || !Number.isFinite(value)) return baseKey;
  if (value >= 90) return "danger";
  if (value >= 70) return "warn";
  return baseKey;
}

export const REGION_COLORS: Record<string, string> = {
  CN: "#EF4444",
  HK: "#F43F5E",
  JP: "#EC4899",
  SG: "#14B8A6",
  US: "#3B82F6",
  EU: "#8B5CF6",
};

const EU_COUNTRY_CODES = new Set([
  "DE",
  "GB",
  "UK",
  "FR",
  "NL",
  "IT",
  "ES",
  "PL",
  "SE",
  "FI",
  "NO",
  "CH",
  "AT",
  "IE",
  "BE",
  "CZ",
  "LU",
  "DK",
  "PT",
  "RO",
  "BG",
  "GR",
  "HU",
  "SK",
  "HR",
  "LT",
  "LV",
  "EE",
  "IS",
  "UA",
]);

const REGION_FALLBACK_PALETTE = [
  "#F59E0B",
  "#10B981",
  "#06B6D4",
  "#6366F1",
] as const;

export function getRegionColor(region?: string | null): string {
  const code = (region ?? "").trim().toUpperCase();
  if (!code) return REGION_FALLBACK_PALETTE[0];
  if (REGION_COLORS[code]) return REGION_COLORS[code];
  if (EU_COUNTRY_CODES.has(code)) return REGION_COLORS.EU;

  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 31 + code.charCodeAt(i)) >>> 0;
  }
  return REGION_FALLBACK_PALETTE[hash % REGION_FALLBACK_PALETTE.length];
}

export const NON_ISP_PALETTE = [
  "#3B82F6",
  "#F59E0B",
  "#EC4899",
  "#84CC16",
  "#0EA5E9",
  "#A16207",
] as const;

export const CHART_PALETTE = NON_ISP_PALETTE;

export function getFixedIspColor(name: string): string | null {
  const normalized = name.toLowerCase();
  if (
    name.includes("电信") ||
    normalized.includes("telecom") ||
    /\bct\b/.test(normalized) ||
    normalized.includes("cn2")
  ) {
    return "#EF4444";
  }
  if (
    name.includes("联通") ||
    normalized.includes("unicom") ||
    /\bcu\b/.test(normalized) ||
    normalized.includes("9929")
  ) {
    return "#14B8A6";
  }
  if (
    name.includes("移动") ||
    normalized.includes("mobile") ||
    /\bcm(i|net)?\b/.test(normalized)
  ) {
    return "#8B5CF6";
  }
  return null;
}

export function assignPingSeriesColors(names: string[]): string[] {
  let nonIspIndex = 0;
  return names.map((name) => {
    const fixed = getFixedIspColor(name);
    if (fixed) return fixed;
    const color = NON_ISP_PALETTE[nonIspIndex % NON_ISP_PALETTE.length];
    nonIspIndex += 1;
    return color;
  });
}

export function getIspOrPaletteColor(name: string, index: number): string {
  return (
    getFixedIspColor(name) ?? NON_ISP_PALETTE[index % NON_ISP_PALETTE.length]
  );
}

export function formatShortIspName(name: string): string {
  const trimmed = name.trim();
  const normalized = trimmed.toLowerCase();
  if (
    trimmed.includes("电信") ||
    normalized.includes("telecom") ||
    /\bct\b/.test(normalized) ||
    normalized.includes("cn2")
  ) {
    return "电信";
  }
  if (
    trimmed.includes("联通") ||
    normalized.includes("unicom") ||
    /\bcu\b/.test(normalized) ||
    normalized.includes("9929")
  ) {
    return "联通";
  }
  if (
    trimmed.includes("移动") ||
    normalized.includes("mobile") ||
    /\bcm(i|net)?\b/.test(normalized)
  ) {
    return "移动";
  }
  return trimmed;
}

export function getLossRatioBucketColor(
  lossPercent: number | null,
  hasData: boolean,
  zeroLossColor = "#BBF7D0",
  avgMs?: number | null,
): string {
  if (!hasData) return "var(--signal-empty)";
  const effectiveLoss =
    lossPercent !== null && Number.isFinite(lossPercent)
      ? Math.max(0, lossPercent)
      : avgMs === null
        ? 100
        : 0;
  if (effectiveLoss <= 0) return zeroLossColor;
  if (effectiveLoss < LOSS_NOTICE) return "#FDE68A";
  if (effectiveLoss < LOSS_ALERT) return "#FBBF24";
  if (effectiveLoss < 20) return "#F97316";
  return "#EF4444";
}

export function getSignalBucketColor(
  avgMs: number | null,
  lossPercent: number | null,
  hasData: boolean,
  p50Ms?: number | null,
): string {
  if (!hasData) return "var(--signal-empty)";
  // Packet loss buckets follow bucket loss ratio gradient; 0% falls back to p50-relative latency colors
  if ((lossPercent !== null && lossPercent > 0) || avgMs === null) {
    return getLossRatioBucketColor(lossPercent, true, "var(--signal-ok)", avgMs);
  }
  if (avgMs >= 500) {
    return "#EF4444";
  }
  const base =
    typeof p50Ms === "number" && Number.isFinite(p50Ms) && p50Ms > 0
      ? p50Ms
      : avgMs;
  const ratio = base > 0 ? avgMs / base : 1;
  if (ratio <= 1.25) return "var(--signal-ok)";
  if (ratio <= 2) return "#F59E0B";
  return "#F97316";
}

export function parseNodeTags(tags?: string | null): string[] {
  if (!tags) return [];
  return tags
    .split(/[;,]/)
    .map((raw) => raw.replace(/<[^>]*>/g, "").trim())
    .filter(Boolean);
}
