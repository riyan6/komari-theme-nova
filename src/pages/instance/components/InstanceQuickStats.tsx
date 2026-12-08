import React from "react";
import { useTranslation } from "react-i18next";
import {
  METRIC_CSS_VARS,
  resolveThresholdColor,
  type MetricColorKey,
} from "@/lib/koumei-tokens";
import type { ProbeNode } from "@/lib/noise-types";
import { formatBytes, formatSpeed } from "@/utils/unitHelper";

export interface InstanceQuickStatsProps {
  node: ProbeNode;
  todayTraffic: { down: number | null; up: number | null };
}

const EMPTY = "—";

/** 数值 + 单位：数字用大号粗体，单位缩小一号并跟随数字颜色。 */
interface ValueParts {
  num: string;
  unit?: string;
}

/**
 * 四列之间的竖线：xl 一行四列时第 2~4 列有竖线；sm 两列时第 2、4 列有竖线；
 * 更窄时单列堆叠，不画分隔线。竖线两侧留出对称内边距，数值不贴线。
 */
const CELL_CLASS = [
  "sm:pr-5 xl:pr-7 xl:pl-0",
  "sm:border-l sm:border-[var(--border)] sm:pl-5 xl:px-7",
  "sm:pr-5 xl:border-l xl:border-[var(--border)] xl:px-7",
  "sm:border-l sm:border-[var(--border)] sm:pl-5 xl:pl-7 xl:pr-0",
] as const;

const CELL_LABEL_CLASS =
  "truncate text-[13px] font-medium text-[var(--fg-muted)]";
const CELL_SUB_CLASS =
  "mt-3 truncate text-[13px] font-normal tabular-nums text-[var(--fg-muted)]";
const CELL_VALUE_CLASS =
  "km-display-num shrink-0 text-[20px] font-bold leading-none";
const VALUE_UNIT_CLASS = "ml-0.5 text-[13px] font-semibold";

const ValueText: React.FC<{
  parts: ValueParts;
  className?: string;
  style?: React.CSSProperties;
}> = ({ parts, className, style }) => (
  <span className={className} style={style}>
    {parts.num}
    {parts.unit && <span className={VALUE_UNIT_CLASS}>{parts.unit}</span>}
  </span>
);

interface MetricCellProps {
  className: string;
  label: string;
  parts: ValueParts;
  percent: number;
  color: MetricColorKey;
  online: boolean;
  sub: string;
}

const MetricCell: React.FC<MetricCellProps> = ({
  className,
  label,
  parts,
  percent,
  color,
  online,
  sub,
}) => {
  const safePercent = Number.isFinite(percent)
    ? Math.min(100, Math.max(0, percent))
    : 0;
  const resolved = resolveThresholdColor(safePercent, color, !online);

  return (
    <div className={`min-w-0 ${className}`}>
      <div className="flex min-h-7 items-baseline justify-between gap-4">
        <span className={CELL_LABEL_CLASS}>{label}</span>
        <ValueText
          parts={parts}
          className={CELL_VALUE_CLASS}
          style={{
            color: online
              ? METRIC_CSS_VARS[resolved].strong
              : "var(--fg-subtle)",
          }}
        />
      </div>

      <div className="mt-3 flex h-5 items-center">
        <div
          aria-hidden="true"
          className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]"
        >
          {online && safePercent > 0 && (
            <div
              className="h-full rounded-full transition-[width,background-color] duration-300 ease-out"
              style={{
                width: `${Math.max(2, safePercent)}%`,
                backgroundColor: METRIC_CSS_VARS[resolved].main,
              }}
            />
          )}
        </div>
      </div>

      <p className={CELL_SUB_CLASS}>{sub}</p>
    </div>
  );
};

interface NetworkCellProps {
  className: string;
  label: string;
  down: ValueParts;
  up: ValueParts;
  sub: string;
  online: boolean;
  downloadLabel: string;
  uploadLabel: string;
}

const NetworkCell: React.FC<NetworkCellProps> = ({
  className,
  label,
  down,
  up,
  sub,
  online,
  downloadLabel,
  uploadLabel,
}) => (
  <div className={`min-w-0 ${className}`}>
    <div className="flex min-h-7 items-baseline justify-between gap-4">
      <span className={CELL_LABEL_CLASS}>{label}</span>
    </div>

    <div className="mt-3 flex h-5 flex-wrap items-center gap-x-5 gap-y-1">
      <span
        className={`${CELL_VALUE_CLASS} inline-flex items-center gap-1 ${
          online ? "text-[var(--fg)]" : "text-[var(--fg-subtle)]"
        }`}
      >
        <span aria-hidden="true" className="text-[var(--c-down)]">
          ↓
        </span>
        <span className="sr-only">{downloadLabel} </span>
        <ValueText parts={down} />
      </span>
      <span
        className={`${CELL_VALUE_CLASS} inline-flex items-center gap-1 ${
          online ? "text-[var(--fg-muted)]" : "text-[var(--fg-subtle)]"
        }`}
      >
        <span aria-hidden="true" className="text-[var(--c-up)]">
          ↑
        </span>
        <span className="sr-only">{uploadLabel} </span>
        <ValueText parts={up} />
      </span>
    </div>

    <p className={CELL_SUB_CLASS}>{sub}</p>
  </div>
);

/**
 * 概况页顶部的实时速览：CPU / 内存 / 磁盘 / 实时网速四列，直接落在页面背景上，不包卡片。
 * 数据来自 useNoiseProbe 的节点（LiveData 每 2 秒轮询），今日流量由页面按周期重新查询。
 */
export const InstanceQuickStats: React.FC<InstanceQuickStatsProps> = ({
  node,
  todayTraffic,
}) => {
  const { t } = useTranslation();
  const online = node.online;

  const percentParts = (value: number): ValueParts =>
    online && Number.isFinite(value)
      ? { num: value.toFixed(1), unit: "%" }
      : { num: EMPTY };

  const speedParts = (bytesPerSec: number): ValueParts => {
    if (!online || !Number.isFinite(bytesPerSec)) return { num: EMPTY };
    const text = formatSpeed(bytesPerSec);
    const separator = text.indexOf(" ");
    return separator < 0
      ? { num: text }
      : { num: text.slice(0, separator), unit: text.slice(separator + 1) };
  };

  const loadText = online
    ? `${t("status.th_load")} ${[node.load1, node.load5, node.load15]
        .map((value) => value.toFixed(2))
        .join(" / ")}`
    : EMPTY;
  const memoryText = online
    ? `${formatBytes(node.memUsed)} / ${formatBytes(node.memTotal)}`
    : EMPTY;
  const diskText = online
    ? `${formatBytes(node.diskUsed)} / ${formatBytes(node.diskTotal)}`
    : EMPTY;

  const todayText =
    todayTraffic.down === null && todayTraffic.up === null
      ? EMPTY
      : `${t("instancePreview.today")} ↓ ${
          todayTraffic.down !== null ? formatBytes(todayTraffic.down) : EMPTY
        } ↑ ${
          todayTraffic.up !== null ? formatBytes(todayTraffic.up) : EMPTY
        }`;

  return (
    <section
      aria-label={t("instancePreview.label")}
      className="km-instance-preview my-4"
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-x-0 sm:gap-y-6 xl:grid-cols-4 xl:gap-0">
        <MetricCell
          className={CELL_CLASS[0]}
          label={t("status.th_cpu")}
          parts={percentParts(node.cpu)}
          percent={node.cpu}
          color="cpu"
          online={online}
          sub={loadText}
        />
        <MetricCell
          className={CELL_CLASS[1]}
          label={t("nodeCard.ram")}
          parts={percentParts(node.mem)}
          percent={node.mem}
          color="mem"
          online={online}
          sub={memoryText}
        />
        <MetricCell
          className={CELL_CLASS[2]}
          label={t("nodeCard.disk")}
          parts={percentParts(node.disk)}
          percent={node.disk}
          color="disk"
          online={online}
          sub={diskText}
        />
        <NetworkCell
          className={CELL_CLASS[3]}
          label={t("instancePreview.realtimeSpeed")}
          down={speedParts(node.downBytes)}
          up={speedParts(node.upBytes)}
          sub={todayText}
          online={online}
          downloadLabel={t("dashboard.downloadRate")}
          uploadLabel={t("dashboard.uploadRate")}
        />
      </div>
    </section>
  );
};
