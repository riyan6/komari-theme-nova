import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";
import {
  Chip,
  LossBadge,
  SignalStrip,
  StatusDot,
} from "@/components/koumei";
import { OsIcon, RegionFlag } from "./NodeBadges";
import type { NodePingPreview } from "@/hooks/useFleetMetrics";
import { useKoumeiText } from "@/lib/koumei-i18n";
import {
  METRIC_CSS_VARS,
  resolveThresholdColor,
  type MetricColorKey,
} from "@/lib/koumei-tokens";
import type { ProbeNode } from "@/lib/noise-types";
import {
  formatBillingInfo,
  formatCompactBytes,
  formatCompactSpeed,
  formatOfflineDuration,
} from "@/utils/statusFormat";

export interface ServerCardGridProps {
  nodes: ProbeNode[];
  pingPreviewMap: ReadonlyMap<string, NodePingPreview>;
}

function getDaysColor(daysLeft: number | null): MetricColorKey | "neutral" {
  if (daysLeft === null || daysLeft > 90) return "neutral";
  if (daysLeft >= 30) return "warn";
  return "danger";
}

interface CardMetricRowProps {
  label: string;
  spec: string;
  rightText: string;
  percent: number;
  color: MetricColorKey;
  barColor?: string;
  online: boolean;
  unlimited?: boolean;
  mutedRight?: boolean;
}

const CardMetricRow: React.FC<CardMetricRowProps> = ({
  label,
  spec,
  rightText,
  percent,
  color,
  barColor,
  online,
  unlimited = false,
  mutedRight = false,
}) => {
  const safePercent = Number.isFinite(percent)
    ? Math.min(100, Math.max(0, percent))
    : 0;
  const resolvedColor = resolveThresholdColor(safePercent, color, !online);
  const fillColor =
    resolvedColor === color && barColor
      ? barColor
      : METRIC_CSS_VARS[resolvedColor].main;
  const showFill = !unlimited && online && safePercent >= 0.5;

  const rightColorClass = !online
    ? "text-[var(--fg-subtle)]"
    : mutedRight
      ? "text-[var(--fg-muted)]"
      : resolvedColor === "danger"
        ? "text-[var(--c-danger-600)]"
        : resolvedColor === "warn"
          ? "text-[var(--c-warn-600)]"
          : "text-[var(--fg)]";

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 whitespace-nowrap">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="w-8 shrink-0 text-[11px] font-medium text-[var(--fg-muted)]">
            {label}
          </span>
          <span className="km-num min-w-0 truncate text-[11px] font-normal text-[var(--fg-muted)]">
            {spec}
          </span>
        </div>
        <span className={`km-num shrink-0 text-[12px] font-semibold ${rightColorClass}`}>
          {rightText}
        </span>
      </div>

      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]">
        {unlimited ? (
          online && <div className="km-bar-unlimited h-full w-full rounded-full" />
        ) : (
          showFill && (
            <div
              className="h-full rounded-full transition-[width,background-color] duration-300 ease-out"
              style={{
                width: `${Math.min(100, Math.max(2, safePercent))}%`,
                backgroundColor: fillColor,
              }}
            />
          )
        )}
      </div>
    </div>
  );
};

const SPEED_BAR_HEIGHTS = [4, 6, 8, 10, 12] as const;

function getSpeedLevel(bytesPerSec: number, online: boolean): number {
  if (!online || !Number.isFinite(bytesPerSec) || bytesPerSec < 1024) return 0;
  if (bytesPerSec < 65_536) return 1;
  if (bytesPerSec < 1_048_576) return 2;
  if (bytesPerSec < 10_485_760) return 3;
  if (bytesPerSec < 52_428_800) return 4;
  return 5;
}

const SpeedLevelMeter: React.FC<{ bytesPerSec: number; online: boolean }> = ({
  bytesPerSec,
  online,
}) => {
  const level = getSpeedLevel(bytesPerSec, online);
  const activeColor = level === 5 ? "var(--c-warn)" : "var(--c-down)";

  return (
    <div
      className="flex items-end gap-[2px]"
      aria-hidden="true"
    >
      {SPEED_BAR_HEIGHTS.map((height, idx) => {
        const active = idx < level;
        return (
          <span
            key={height}
            className="w-[3px] rounded-full transition-colors duration-200"
            style={{
              height,
              backgroundColor: active ? activeColor : "var(--track)",
            }}
          />
        );
      })}
    </div>
  );
};

export const ServerCardGrid: React.FC<ServerCardGridProps> = ({
  nodes,
  pingPreviewMap,
}) => {
  const { t } = useTranslation();
  const text = useKoumeiText();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();

  return (
    <div className="grid grid-cols-1 gap-3.5 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3 min-[1200px]:grid-cols-4">
      {nodes.map((node, index) => {
        const pingPreview = node.online
          ? pingPreviewMap.get(node.uuid)
          : undefined;

        const hasLimit = node.trafficLimit > 0;
        const trafficPct = hasLimit
          ? Math.min(100, Math.max(0, node.trafficPercent))
          : 0;
        const trafficRightText = !hasLimit
          ? "∞"
          : trafficPct > 0 && trafficPct < 1
            ? "<1%"
            : `${Math.round(trafficPct)}%`;

        const billing = formatBillingInfo(
          {
            price: node.price,
            billingCycle: node.billingCycle,
            currency: node.currency,
            expiredAt: node.expiredAt,
            daysLeft: node.daysLeft,
          },
          t,
        );
        const uptimeDays =
          node.online && node.uptime >= 86400
            ? Math.floor(node.uptime / 86400)
            : null;
        const billingTextLen =
          (billing.priceText?.length ?? 0) + (billing.remainText?.length ?? 0);
        const showUptimeChip = uptimeDays !== null && billingTextLen <= 22;
        const hasChips = Boolean(
          billing.priceText || billing.remainText || showUptimeChip,
        );

        return (
          <motion.article
            key={node.uuid}
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.2,
              delay: reducedMotion ? 0 : Math.min(index, 11) * 0.025,
              ease: "easeOut",
            }}
            onClick={() => navigate(`/instance/${node.uuid}`)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                navigate(`/instance/${node.uuid}`);
              }
            }}
            tabIndex={0}
            role="button"
            className={`group km-card km-glass-hover flex min-w-0 cursor-pointer flex-col gap-2 !rounded-[16px] p-4 focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
              !node.online
                ? "border-t-2 border-t-[var(--c-danger)] border-[var(--c-danger)]/20 bg-[color-mix(in_oklab,var(--c-danger)_2.5%,var(--surface-solid))]"
                : ""
            }`}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              {/* 1. Header: Flag + 14px Name aligned with OsIcon/StatusDot or Offline Pill */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <RegionFlag
                    region={node.region}
                    className="!h-[14px] !w-[20px] !rounded-[2px]"
                  />
                  <h3
                    title={node.name}
                    className={`min-w-0 flex-1 truncate whitespace-nowrap text-[14px] font-semibold leading-tight ${
                      node.online ? "text-[var(--fg)]" : "text-[var(--fg-muted)]"
                    }`}
                  >
                    {node.name}
                  </h3>
                </div>

                {node.online ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <OsIcon os={node.os} size={14} />
                    <StatusDot status="online" size={7} />
                  </div>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[7px] bg-[var(--c-danger-50)] px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-[var(--c-danger-600)]">
                    <StatusDot status="offline" size={6} />
                    <span>{formatOfflineDuration(node.lastSeen, t)}</span>
                  </span>
                )}
              </div>

              {/* 2. Precision Horizontal Metric Bars: CPU / RAM / Disk / Traffic */}
              <div className="space-y-2 pt-0.5">
                <CardMetricRow
                  label="CPU"
                  spec={`${node.cores}C · ${node.online ? node.load1.toFixed(2) : "—"}`}
                  rightText={node.online ? `${Math.round(node.cpu)}%` : "—"}
                  percent={node.cpu}
                  color="cpu"
                  online={node.online}
                />

                <CardMetricRow
                  label={t("nodeCard.ram")}
                  spec={
                    node.online
                      ? `${formatCompactBytes(node.memUsed)} / ${formatCompactBytes(node.memTotal)}`
                      : `— / ${formatCompactBytes(node.memTotal)}`
                  }
                  rightText={node.online ? `${Math.round(node.mem)}%` : "—"}
                  percent={node.mem}
                  color="mem"
                  online={node.online}
                />

                <CardMetricRow
                  label={t("nodeCard.disk")}
                  spec={
                    node.online
                      ? `${formatCompactBytes(node.diskUsed)} / ${formatCompactBytes(node.diskTotal)}`
                      : `— / ${formatCompactBytes(node.diskTotal)}`
                  }
                  rightText={node.online ? `${Math.round(node.disk)}%` : "—"}
                  percent={node.disk}
                  color="disk"
                  barColor="#55A57D"
                  online={node.online}
                />

                <CardMetricRow
                  label={text.traffic}
                  spec={
                    hasLimit
                      ? `${formatCompactBytes(node.trafficUsed)} / ${formatCompactBytes(node.trafficLimit)}`
                      : formatCompactBytes(node.total)
                  }
                  rightText={trafficRightText}
                  percent={trafficPct >= 1 ? trafficPct : 0}
                  color="traffic"
                  online={node.online}
                  unlimited={!hasLimit}
                  mutedRight={!hasLimit || trafficPct < 1}
                />
              </div>

              {/* 3. Live Speed Row + Logarithmic Activity Level Meter */}
              <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
                <div className="flex min-w-0 items-center gap-3 whitespace-nowrap text-[12px]">
                  <span className="km-num inline-flex items-center gap-1">
                    <span
                      className={
                        node.online
                          ? "text-[var(--c-down-600)]"
                          : "text-[var(--fg-subtle)]"
                      }
                    >
                      ↓
                    </span>
                    <span
                      className={
                        node.online
                          ? "text-[var(--fg)]"
                          : "text-[var(--fg-subtle)]"
                      }
                    >
                      {node.online ? formatCompactSpeed(node.downBytes) : "—"}
                    </span>
                  </span>

                  <span className="km-num inline-flex items-center gap-1">
                    <span
                      className={
                        node.online
                          ? "text-[var(--c-up-600)]"
                          : "text-[var(--fg-subtle)]"
                      }
                    >
                      ↑
                    </span>
                    <span
                      className={
                        node.online
                          ? "text-[var(--fg)]"
                          : "text-[var(--fg-subtle)]"
                      }
                    >
                      {node.online ? formatCompactSpeed(node.upBytes) : "—"}
                    </span>
                  </span>
                </div>

                <SpeedLevelMeter
                  bytesPerSec={node.online ? node.downBytes + node.upBytes : 0}
                  online={node.online}
                />
              </div>

              {/* 4. Delay / Loss Section (two-row per target: name+latency left, text-only loss right, full-width signal rail) */}
              {pingPreview && pingPreview.targets.length > 0 ? (
                <div className="border-t border-[var(--border)] pt-1">
                  <div className="-mx-2 -mb-1 space-y-1 rounded-[10px] px-2 py-1.5 transition-colors duration-150 hover:bg-[var(--track)]/70">
                    {pingPreview.targets.map((target) => {
                      const msValue = target.latestMs ?? target.avgMs;
                      return (
                        <div key={target.taskId} className="min-w-0">
                          <div className="flex items-baseline justify-between gap-2 whitespace-nowrap">
                            <div className="flex min-w-0 items-baseline gap-2">
                              <span
                                title={target.name}
                                className="min-w-0 truncate text-[11px] font-medium leading-[16px] text-[var(--fg-muted)]"
                              >
                                {target.name}
                              </span>
                              <span
                                className={`km-num shrink-0 text-[11.5px] font-semibold leading-[16px] ${
                                  msValue !== null
                                    ? "text-[var(--fg)]"
                                    : "text-[var(--fg-subtle)]"
                                }`}
                              >
                                {msValue !== null
                                  ? `${Math.round(msValue)}ms`
                                  : "—"}
                              </span>
                            </div>
                            <LossBadge
                              lossPercent={target.lossPercent}
                              variant="text"
                              className="h-auto text-[12px] leading-[16px]"
                            />
                          </div>
                          <SignalStrip
                            buckets={target.buckets20}
                            p50Ms={target.p50Ms}
                            minBarWidth={6}
                            height={6}
                            gap={2}
                            radius={2}
                            displayRangeHours={1}
                            className="w-full min-w-0"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="border-t border-[var(--border)] pt-2">
                  <div className="flex h-[62px] items-center justify-center rounded-[10px] border border-dashed border-[var(--border)] px-3 text-center text-[11px] text-[var(--fg-subtle)]">
                    {text.noPingConfigured}
                  </div>
                </div>
              )}
            </div>

            {/* 5. Bottom Chip Row: Price, Remaining Days, Uptime */}
            {hasChips && (
              <div className="mt-auto flex items-center gap-1.5 overflow-hidden border-t border-[var(--border)] pt-1.5 whitespace-nowrap">
                {billing.priceText && (
                  <Chip color="price" className="h-[22px] max-w-[120px]">
                    <span className="truncate">{billing.priceText}</span>
                  </Chip>
                )}
                {billing.remainText && (
                  <Chip
                    color={getDaysColor(node.daysLeft)}
                    title={billing.expiryTooltip}
                    className="h-[22px] max-w-[120px]"
                  >
                    <span className="truncate">{billing.remainText}</span>
                  </Chip>
                )}
                {showUptimeChip && uptimeDays !== null && (
                  <Chip color="neutral" className="h-[22px]">
                    <span>{text.uptimeDays(uptimeDays)}</span>
                  </Chip>
                )}
              </div>
            )}
          </motion.article>
        );
      })}
    </div>
  );
};
