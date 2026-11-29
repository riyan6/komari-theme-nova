import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpDown, WifiOff } from "lucide-react";
import {
  Chip,
  DualSparkline,
  LossBadge,
  RingGauge,
  SignalStrip,
  StatusDot,
} from "@/components/koumei";
import { OsIcon, RegionFlag } from "./NodeBadges";
import type { NodePingPreview } from "@/hooks/useFleetMetrics";
import { isNodeHighLoad } from "@/hooks/useFleetMetrics";
import { useKoumeiText } from "@/lib/koumei-i18n";
import {
  METRIC_CSS_VARS,
  formatShortIspName,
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

function getDaysColor(daysLeft: number | null): MetricColorKey {
  if (daysLeft === null || daysLeft > 90) return "ok";
  if (daysLeft >= 30) return "warn";
  return "danger";
}

export const ServerCardGrid: React.FC<ServerCardGridProps> = ({
  nodes,
  pingPreviewMap,
}) => {
  const { t } = useTranslation();
  const text = useKoumeiText();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();

  return (
    <div className="grid grid-cols-1 gap-4 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3 min-[1200px]:grid-cols-4">
      {nodes.map((node, index) => {
        const isHighLoad = isNodeHighLoad(node);
        const pingPreview = node.online
          ? pingPreviewMap.get(node.uuid)
          : undefined;

        const hoverGlow = !node.online
          ? "rgba(239, 68, 68, 0.14)"
          : isHighLoad
            ? "rgba(249, 115, 22, 0.14)"
            : "rgba(59, 130, 246, 0.12)";

        const downSeries = node.history.map((s) => (s.down ?? 0) * 1024);
        const upSeries = node.history.map((s) => (s.up ?? 0) * 1024);

        const hasLimit = node.trafficLimit > 0;
        const trafficPct = hasLimit
          ? Math.min(100, Math.max(0, node.trafficPercent))
          : 0;
        const trafficColor = resolveThresholdColor(trafficPct, "traffic");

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
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.22,
              delay: reducedMotion ? 0 : Math.min(index, 11) * 0.03,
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
            style={
              {
                "--hover-glow": hoverGlow,
              } as React.CSSProperties
            }
            className="group km-glass km-glass-hover flex min-w-0 cursor-pointer flex-col gap-1.5 !rounded-[18px] p-4 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              {/* Offline top notice */}
              {!node.online && (
                <div className="flex items-center gap-1.5 rounded-[10px] bg-[var(--c-danger-50)] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-[var(--c-danger-600)]">
                  <WifiOff size={12} className="shrink-0" />
                  <span className="truncate">
                    {text.offlineLastSeen(
                      formatOfflineDuration(node.lastSeen, t),
                    )}
                  </span>
                </div>
              )}

              {/* 1. Header: Flag + 14px Name aligned with OsIcon + StatusDot */}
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

                <div className="flex shrink-0 items-center gap-2">
                  <OsIcon os={node.os} size={14} />
                  <StatusDot
                    status={node.online ? "online" : "offline"}
                    size={7}
                  />
                </div>
              </div>

              {/* 2. Three 52px RingGauges */}
              <div className="grid grid-cols-3 gap-1.5">
                <div className="flex min-w-0 flex-col items-center text-center">
                  <RingGauge
                    value={node.cpu}
                    size={52}
                    stroke={5}
                    color="cpu"
                    muted={!node.online}
                  />
                  <div className="mt-0.5 whitespace-nowrap text-[11px] font-medium leading-[13px] text-[var(--fg-muted)]">
                    CPU
                  </div>
                  <div className="km-num w-full truncate whitespace-nowrap text-[10px] font-normal leading-[12px] text-[var(--fg-subtle)]">
                    {node.cores}C · {node.online ? node.load1.toFixed(2) : "—"}
                  </div>
                </div>

                <div className="flex min-w-0 flex-col items-center text-center">
                  <RingGauge
                    value={node.mem}
                    size={52}
                    stroke={5}
                    color="mem"
                    muted={!node.online}
                  />
                  <div className="mt-0.5 whitespace-nowrap text-[11px] font-medium leading-[13px] text-[var(--fg-muted)]">
                    {t("nodeCard.ram")}
                  </div>
                  <div className="km-num w-full truncate whitespace-nowrap text-[10px] font-normal leading-[12px] text-[var(--fg-subtle)]">
                    {node.online
                      ? `${formatCompactBytes(node.memUsed)} / ${formatCompactBytes(node.memTotal)}`
                      : `— / ${formatCompactBytes(node.memTotal)}`}
                  </div>
                </div>

                <div className="flex min-w-0 flex-col items-center text-center">
                  <RingGauge
                    value={node.disk}
                    size={52}
                    stroke={5}
                    color="disk"
                    muted={!node.online}
                  />
                  <div className="mt-0.5 whitespace-nowrap text-[11px] font-medium leading-[13px] text-[var(--fg-muted)]">
                    {t("nodeCard.disk")}
                  </div>
                  <div className="km-num w-full truncate whitespace-nowrap text-[10px] font-normal leading-[12px] text-[var(--fg-subtle)]">
                    {node.online
                      ? `${formatCompactBytes(node.diskUsed)} / ${formatCompactBytes(node.diskTotal)}`
                      : `— / ${formatCompactBytes(node.diskTotal)}`}
                  </div>
                </div>
              </div>

              {/* 3. Traffic Row + 6px Progress Bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 whitespace-nowrap text-[12px]">
                  <span className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                    <ArrowUpDown
                      size={13}
                      className="shrink-0"
                      style={{
                        color: node.online
                          ? "var(--c-traffic-600)"
                          : "var(--fg-subtle)",
                      }}
                    />
                    <span>{text.traffic}</span>
                  </span>
                  <span className="km-num truncate text-[var(--fg)]">
                    {hasLimit
                      ? `${formatCompactBytes(node.trafficUsed)} / ${formatCompactBytes(node.trafficLimit)}`
                      : `${formatCompactBytes(node.total)} / ∞`}
                  </span>
                </div>

                {hasLimit ? (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${trafficPct}%`,
                        background: node.online
                          ? `linear-gradient(90deg, ${METRIC_CSS_VARS[trafficColor].main}, ${METRIC_CSS_VARS[trafficColor].strong})`
                          : "var(--fg-subtle)",
                        opacity: node.online ? 1 : 0.35,
                      }}
                    />
                  </div>
                ) : (
                  <div
                    className={`h-1.5 w-full rounded-full ${
                      node.online ? "km-bar-unlimited" : "bg-[var(--track)]"
                    }`}
                  />
                )}
              </div>

              {/* 4. Borderless Live Speed Row + Elastic 24px Sparkline */}
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span
                  className="km-num shrink-0 text-[12px]"
                  style={{
                    color: node.online
                      ? "var(--c-down-600)"
                      : "var(--fg-subtle)",
                  }}
                >
                  ↓ {node.online ? formatCompactSpeed(node.downBytes) : "—"}
                </span>

                <DualSparkline
                  responsive
                  down={downSeries}
                  up={upSeries}
                  height={24}
                  muted={!node.online}
                  formatValue={(v) => formatCompactSpeed(v)}
                  className="min-w-0 flex-1"
                />

                <span
                  className="km-num shrink-0 text-right text-[12px]"
                  style={{
                    color: node.online ? "var(--c-up-600)" : "var(--fg-subtle)",
                  }}
                >
                  ↑ {node.online ? formatCompactSpeed(node.upBytes) : "—"}
                </span>
              </div>

              {/* 5. Delay / Loss Section (with unified-height placeholder when no data) */}
              {pingPreview && pingPreview.targets.length > 0 ? (
                <div className="space-y-1 border-t border-[var(--border)] pt-1.5">
                  <div className="whitespace-nowrap text-[11px] font-medium leading-none text-[var(--fg-muted)]">
                    {text.delayLossTitle}
                  </div>
                  <div
                    className="grid items-center gap-x-1.5 gap-y-1.5"
                    style={{
                      gridTemplateColumns:
                        "6px fit-content(64px) minmax(0, 1fr) 48px 44px",
                    }}
                  >
                    {pingPreview.targets.map((target) => {
                      const msValue = target.latestMs ?? target.avgMs;
                      return (
                        <React.Fragment key={target.taskId}>
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: target.color }}
                          />
                          <span
                            title={target.name}
                            className="min-w-[28px] max-w-[64px] truncate whitespace-nowrap text-[12px] font-medium leading-5 text-[var(--fg)]"
                          >
                            {formatShortIspName(target.name)}
                          </span>
                          <SignalStrip
                            buckets={target.buckets20}
                            p50Ms={target.p50Ms}
                            height={10}
                            gap={1.5}
                            radius={2}
                            displayRangeHours={1}
                            className="w-full min-w-0"
                          />
                          <span className="km-num w-[48px] text-right text-[12px] font-semibold leading-5 whitespace-nowrap text-[var(--fg)]">
                            {msValue !== null
                              ? `${Math.round(msValue)}ms`
                              : "—"}
                          </span>
                          <div className="flex w-[44px] items-center justify-end">
                            <LossBadge
                              lossPercent={target.lossPercent}
                              className="h-[16px] rounded-[5px] px-1.5 text-[10.5px]"
                            />
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="border-t border-[var(--border)] pt-1.5">
                  <div className="flex h-[86px] items-center justify-center rounded-[12px] border border-dashed border-[var(--border)] px-3 text-center text-[12px] text-[var(--fg-subtle)]">
                    {text.noPingConfigured}
                  </div>
                </div>
              )}
            </div>

            {/* 6. Bottom Chip Row: Price, Remaining Days, Uptime (<=3, no +N, mt-auto aligned) */}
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
