import React from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpDown, Cpu, HardDrive, MemoryStick } from "lucide-react";
import { IconChip } from "@/components/koumei";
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

/** 数值 + 单位：数字用大号粗体，单位缩小一号并跟随对应层级颜色。 */
interface ValueParts {
  num: string;
  unit?: string;
}

const ValueText: React.FC<{
  parts: ValueParts;
  className?: string;
  unitClassName?: string;
  style?: React.CSSProperties;
}> = ({
  parts,
  className,
  unitClassName = "ml-0.5 text-[13px] font-semibold",
  style,
}) => (
  <span className={className} style={style}>
    {parts.num}
    {parts.unit && <span className={unitClassName}>{parts.unit}</span>}
  </span>
);

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  parts: ValueParts;
  percent: number;
  color: MetricColorKey;
  online: boolean;
  sub: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
  icon,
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
    <article className="km-glass flex min-w-0 flex-col justify-between gap-3 p-4">
      <div className="flex min-w-0 items-center gap-2">
        <IconChip
          icon={icon}
          color={online ? resolved : color}
          size="sm"
          muted={!online}
        />
        <span className="truncate text-[13px] font-medium text-[var(--fg-muted)]">
          {label}
        </span>
      </div>

      <div className="flex min-h-[26px] items-baseline whitespace-nowrap">
        <ValueText
          parts={parts}
          className="km-display-num text-[24px] leading-none"
          style={{
            color: online
              ? METRIC_CSS_VARS[resolved].strong
              : "var(--fg-subtle)",
          }}
        />
      </div>

      <div className="space-y-2">
        <p
          className={`truncate text-[13px] font-normal leading-tight tabular-nums ${
            online ? "text-[var(--fg-muted)]" : "text-[var(--fg-subtle)]"
          }`}
        >
          {sub}
        </p>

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
    </article>
  );
};

interface NetworkCardProps {
  icon: React.ReactNode;
  label: string;
  down: ValueParts;
  up: ValueParts;
  todayLabel: string;
  todayTraffic: { down: number | null; up: number | null };
  downBytes: number;
  upBytes: number;
  online: boolean;
  downloadLabel: string;
  uploadLabel: string;
}

const NetworkCard: React.FC<NetworkCardProps> = ({
  icon,
  label,
  down,
  up,
  todayLabel,
  todayTraffic,
  downBytes,
  upBytes,
  online,
  downloadLabel,
  uploadLabel,
}) => {
  const hasTodayTraffic =
    todayTraffic.down !== null || todayTraffic.up !== null;
  const todayDown = todayTraffic.down ?? 0;
  const todayUp = todayTraffic.up ?? 0;
  const todaySum = todayDown + todayUp;
  const liveSum = online ? Math.max(0, downBytes) + Math.max(0, upBytes) : 0;

  let downRatioPct = 0;
  let hasSplit = false;
  if (todayTraffic.down !== null && todayTraffic.up !== null && todaySum > 0) {
    downRatioPct = (todayDown / todaySum) * 100;
    hasSplit = true;
  } else if (liveSum > 0) {
    downRatioPct = (Math.max(0, downBytes) / liveSum) * 100;
    hasSplit = true;
  }
  const upRatioPct = hasSplit ? 100 - downRatioPct : 0;

  return (
    <article className="km-glass flex min-w-0 flex-col justify-between gap-3 p-4">
      <div className="flex min-w-0 items-center gap-2">
        <IconChip icon={icon} color="down" size="sm" muted={!online} />
        <span className="truncate text-[13px] font-medium text-[var(--fg-muted)]">
          {label}
        </span>
      </div>

      <div className="flex min-h-[26px] flex-wrap items-baseline gap-x-4 gap-y-1 whitespace-nowrap">
        <span
          className={`km-display-num inline-flex items-baseline gap-1 text-[21px] leading-none sm:text-[22px] ${
            online ? "text-[var(--fg)]" : "text-[var(--fg-subtle)]"
          }`}
        >
          <span
            aria-hidden="true"
            className="text-[15px] font-bold text-[var(--c-down)]"
          >
            ↓
          </span>
          <span className="sr-only">{downloadLabel} </span>
          <ValueText
            parts={down}
            unitClassName="ml-0.5 text-[13px] font-semibold text-[var(--fg-muted)]"
          />
        </span>
        <span
          className={`km-display-num inline-flex items-baseline gap-1 text-[21px] leading-none sm:text-[22px] ${
            online ? "text-[var(--fg)]" : "text-[var(--fg-subtle)]"
          }`}
        >
          <span
            aria-hidden="true"
            className="text-[15px] font-bold text-[var(--c-up)]"
          >
            ↑
          </span>
          <span className="sr-only">{uploadLabel} </span>
          <ValueText
            parts={up}
            unitClassName="ml-0.5 text-[13px] font-semibold text-[var(--fg-muted)]"
          />
        </span>
      </div>

      <div className="space-y-2">
        <p className="flex min-w-0 items-center gap-2 truncate text-[13px] font-normal leading-tight tabular-nums text-[var(--fg-muted)]">
          {hasTodayTraffic ? (
            <>
              <span className="shrink-0">{todayLabel}</span>
              <span className="inline-flex min-w-0 items-center gap-2.5 truncate">
                <span className="truncate">
                  <span aria-hidden="true" className="text-[var(--c-down-600)]">
                    ↓{" "}
                  </span>
                  {todayTraffic.down !== null
                    ? formatBytes(todayTraffic.down)
                    : EMPTY}
                </span>
                <span className="truncate">
                  <span aria-hidden="true" className="text-[var(--c-up-600)]">
                    ↑{" "}
                  </span>
                  {todayTraffic.up !== null
                    ? formatBytes(todayTraffic.up)
                    : EMPTY}
                </span>
              </span>
            </>
          ) : (
            <span className="text-[var(--fg-subtle)]">{EMPTY}</span>
          )}
        </p>

        <div
          aria-hidden="true"
          className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]"
        >
          {hasSplit && (
            <>
              <div
                className="h-full transition-[width] duration-300 ease-out"
                style={{
                  width: `${downRatioPct}%`,
                  backgroundColor: "var(--c-down)",
                }}
              />
              <div
                className="h-full transition-[width] duration-300 ease-out"
                style={{
                  width: `${upRatioPct}%`,
                  backgroundColor: "var(--c-up)",
                }}
              />
            </>
          )}
        </div>
      </div>
    </article>
  );
};

/**
 * 概况页顶部的实时速览：CPU / 内存 / 磁盘 / 实时网速四张玻璃拟态卡片，
 * 与概览页 StatusHero 及下方图表卡片保持统一的圆角、IconChip 与色阶体系。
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

  return (
    <section
      aria-label={t("instancePreview.label")}
      className="km-instance-preview"
    >
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={<Cpu size={14} />}
          label={t("status.th_cpu")}
          parts={percentParts(node.cpu)}
          percent={node.cpu}
          color="cpu"
          online={online}
          sub={loadText}
        />
        <MetricCard
          icon={<MemoryStick size={14} />}
          label={t("nodeCard.ram")}
          parts={percentParts(node.mem)}
          percent={node.mem}
          color="mem"
          online={online}
          sub={memoryText}
        />
        <MetricCard
          icon={<HardDrive size={14} />}
          label={t("nodeCard.disk")}
          parts={percentParts(node.disk)}
          percent={node.disk}
          color="disk"
          online={online}
          sub={diskText}
        />
        <NetworkCard
          icon={<ArrowUpDown size={14} />}
          label={t("instancePreview.realtimeSpeed")}
          down={speedParts(node.downBytes)}
          up={speedParts(node.upBytes)}
          todayLabel={t("instancePreview.today")}
          todayTraffic={todayTraffic}
          downBytes={node.downBytes}
          upBytes={node.upBytes}
          online={online}
          downloadLabel={t("dashboard.downloadRate")}
          uploadLabel={t("dashboard.uploadRate")}
        />
      </div>
    </section>
  );
};
