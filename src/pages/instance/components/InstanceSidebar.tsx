import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Box,
  Calendar,
  Check,
  Copy,
  Cpu,
  Globe,
  HardDrive,
  Layers,
  MemoryStick,
  Network,
  Server,
  Shield,
  Terminal,
  Wallet,
} from "lucide-react";
import { Chip, IconChip, RingGauge } from "@/components/koumei";
import { OsIcon } from "@/components/status/NodeBadges";
import { cn } from "@/lib/utils";
import type { ProbeNode } from "@/lib/noise-types";
import { useKoumeiText } from "@/lib/koumei-i18n";
import {
  METRIC_CSS_VARS,
  resolveThresholdColor,
  type MetricColorKey,
} from "@/lib/koumei-tokens";
import { toCnyAmount } from "@/utils/currency";
import {
  formatBillingInfo,
  formatCompactBytes,
  formatCompactSpeed,
  parseValidExpiryDate,
} from "@/utils/statusFormat";
import { formatBytes } from "@/utils/unitHelper";

export interface InstanceSidebarProps {
  node: ProbeNode;
  cnyRates: Record<string, number>;
  peak24h: { down: number | null; up: number | null };
  className?: string;
}

const SidebarRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}> = ({ icon, label, value }) => (
  <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] py-2.5 last:border-b-0">
    <span className="inline-flex min-w-0 items-center gap-2 text-[12px] text-[var(--fg-muted)]">
      <span className="shrink-0 text-[var(--fg-subtle)]">{icon}</span>
      <span className="truncate">{label}</span>
    </span>
    <span className="min-w-0 text-right text-[14px] font-medium text-[var(--fg)]">
      {value}
    </span>
  </div>
);

export const InstanceSidebar: React.FC<InstanceSidebarProps> = ({
  node,
  cnyRates,
  peak24h,
  className,
}) => {
  const { t } = useTranslation();
  const text = useKoumeiText();
  const [copiedIp, setCopiedIp] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopyIp = () => {
    if (!node.ip) return;
    void navigator.clipboard?.writeText(node.ip);
    setCopiedIp(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCopiedIp(false);
      timerRef.current = null;
    }, 1400);
  };

  // Billing metrics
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
  const priceCny = toCnyAmount(node.price, node.currency, cnyRates);
  const monthlyAvgCny =
    priceCny > 0 && node.billingCycle > 0
      ? priceCny * (30 / node.billingCycle)
      : null;
  const remainingValueCny =
    priceCny > 0 &&
    node.billingCycle > 0 &&
    node.daysLeft !== null &&
    node.daysLeft > 0
      ? priceCny * Math.min(1, node.daysLeft / node.billingCycle)
      : null;
  const expiryDate = parseValidExpiryDate(node.expiredAt);

  const cycleRatioPct =
    node.daysLeft !== null && node.billingCycle > 0
      ? Math.min(100, Math.max(0, (node.daysLeft / node.billingCycle) * 100))
      : node.billingCycle === -1 || node.price === -1
        ? 100
        : 0;
  const cycleColor: MetricColorKey =
    node.daysLeft === null || node.daysLeft > 90
      ? "ok"
      : node.daysLeft >= 30
        ? "warn"
        : "danger";

  // Traffic metrics
  const trafficLimited = node.trafficLimit > 0;
  const trafficPct = trafficLimited
    ? Math.min(100, Math.max(0, node.trafficPercent))
    : 0;
  const trafficColor = resolveThresholdColor(trafficPct, "traffic");

  // Optional rawNode CPU score if provided by backend
  const rawRecord = node.rawNode as unknown as Record<string, unknown> | undefined;
  const rawScore =
    rawRecord && typeof rawRecord.cpu_score === "number"
      ? rawRecord.cpu_score
      : rawRecord && typeof rawRecord.score === "number"
        ? rawRecord.score
        : null;

  const hasIpv4 = Boolean(node.rawNode?.ipv4);
  const hasIpv6 = Boolean(node.rawNode?.ipv6);

  return (
    <aside
      id="details"
      className={cn(
        "scroll-mt-24 grid grid-cols-1 gap-4 rounded-[20px] md:grid-cols-2 xl:sticky xl:top-[88px] xl:grid-cols-1 xl:max-h-[calc(100vh-104px)] xl:overflow-y-auto km-no-scrollbar",
        className,
      )}
    >
      {/* 1. Billing Card */}
      <div className="km-glass p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <IconChip icon={<Wallet size={16} />} color="price" size="sm" />
          <h3 className="text-[16px] font-semibold text-[var(--fg)]">
            {text.billing}
          </h3>
        </div>

        <div className="mb-3 flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3.5">
          <div className="min-w-0">
            <div className="text-[12px] text-[var(--fg-muted)]">
              {text.nodePrice}
            </div>
            <div className="km-display-num mt-0.5 truncate text-[24px] leading-tight text-[var(--fg)]">
              {billing.priceText ?? "—"}
            </div>
          </div>

          <RingGauge
            value={cycleRatioPct}
            size={64}
            stroke={5.5}
            color={cycleColor}
            disableThresholds
            center={
              <span className="km-num text-[12px] font-bold text-[var(--fg)]">
                {node.daysLeft !== null
                  ? node.daysLeft <= 0
                    ? "0d"
                    : node.daysLeft > 36500
                      ? "∞"
                      : `${node.daysLeft}d`
                  : node.billingCycle === -1 || node.price === -1
                    ? "∞"
                    : "—"}
              </span>
            }
          />
        </div>

        <div>
          <SidebarRow
            icon={<Wallet size={14} />}
            label={text.monthlyAvg}
            value={
              <span className="km-num">
                {monthlyAvgCny !== null ? `¥${monthlyAvgCny.toFixed(2)}` : "—"}
              </span>
            }
          />
          <SidebarRow
            icon={<Activity size={14} />}
            label={text.remainingValue}
            value={
              <span className="km-num text-[var(--c-price-600)]">
                {remainingValueCny !== null
                  ? `¥${remainingValueCny.toFixed(2)}`
                  : "—"}
              </span>
            }
          />
          <SidebarRow
            icon={<Calendar size={14} />}
            label={text.remainingTime}
            value={
              <span className="km-num">
                {expiryDate
                  ? expiryDate.toISOString().slice(0, 10)
                  : billing.remainText ?? "—"}
              </span>
            }
          />
        </div>
      </div>

      {/* 2. Traffic Card */}
      <div className="km-glass p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <IconChip icon={<ArrowUpDown size={16} />} color="traffic" size="sm" />
            <h3 className="text-[16px] font-semibold text-[var(--fg)]">
              {text.traffic}
            </h3>
          </div>
          <span className="km-num text-[12px] text-[var(--fg)]">
            {trafficLimited
              ? `${formatCompactBytes(node.trafficUsed)} / ${formatCompactBytes(node.trafficLimit)}`
              : `${formatCompactBytes(node.total)} / ∞`}
          </span>
        </div>

        <div className="mb-3 border-b border-[var(--border)] pb-3.5">
          {trafficLimited ? (
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--track)]">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${trafficPct}%`,
                  background: `linear-gradient(90deg, ${METRIC_CSS_VARS[trafficColor].main}, ${METRIC_CSS_VARS[trafficColor].strong})`,
                }}
              />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="km-bar-unlimited h-2 flex-1 rounded-full" />
              <span className="km-num text-[12px] text-[var(--c-traffic-600)]">
                ∞
              </span>
            </div>
          )}
        </div>

        <div>
          <SidebarRow
            icon={<ArrowDown size={14} />}
            label={`${text.cumulative} ↓`}
            value={
              <span className="km-num text-[var(--c-down-600)]">
                {formatBytes(node.totalDown)}
              </span>
            }
          />
          <SidebarRow
            icon={<ArrowUp size={14} />}
            label={`${text.cumulative} ↑`}
            value={
              <span className="km-num text-[var(--c-up-600)]">
                {formatBytes(node.totalUp)}
              </span>
            }
          />
          <SidebarRow
            icon={<ArrowDown size={14} />}
            label={`${text.peak24h} ↓`}
            value={
              <span className="km-num text-[var(--c-down-600)]">
                {peak24h.down !== null
                  ? formatCompactSpeed(peak24h.down)
                  : node.online
                    ? formatCompactSpeed(node.downBytes)
                    : "—"}
              </span>
            }
          />
          <SidebarRow
            icon={<ArrowUp size={14} />}
            label={`${text.peak24h} ↑`}
            value={
              <span className="km-num text-[var(--c-up-600)]">
                {peak24h.up !== null
                  ? formatCompactSpeed(peak24h.up)
                  : node.online
                    ? formatCompactSpeed(node.upBytes)
                    : "—"}
              </span>
            }
          />
        </div>
      </div>

      {/* 3. Hardware Card */}
      <div className="km-glass p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <IconChip icon={<Cpu size={16} />} color="cpu" size="sm" />
          <h3 className="text-[16px] font-semibold text-[var(--fg)]">
            {text.hardware}
          </h3>
        </div>

        <div>
          <SidebarRow
            icon={<IconChip icon={<Cpu size={13} />} color="cpu" size="sm" />}
            label={t("admin.nodeDetail.cpu")}
            value={
              <span className="block max-w-[190px] truncate text-[13px]" title={node.cpuModel}>
                {node.cpuModel ? `${node.cpuModel} · ${node.cores}C` : `${node.cores}C`}
              </span>
            }
          />

          {rawScore !== null && Number.isFinite(rawScore) && (
            <SidebarRow
              icon={<Activity size={14} />}
              label={text.cpuScore}
              value={
                <div className="inline-flex items-center gap-2">
                  <Chip color="cpu">{Math.round(rawScore)}</Chip>
                  <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[var(--track)]">
                    <div
                      className="h-full rounded-full bg-[var(--c-cpu)]"
                      style={{ width: `${Math.min(100, Math.max(0, rawScore / 50))}%` }}
                    />
                  </div>
                </div>
              }
            />
          )}

          <SidebarRow
            icon={<IconChip icon={<MemoryStick size={13} />} color="mem" size="sm" />}
            label={t("nodeCard.ram")}
            value={
              <span className="km-num text-[13px]">
                {node.online ? formatCompactBytes(node.memUsed) : "—"} /{" "}
                {formatCompactBytes(node.memTotal)}
              </span>
            }
          />
          <SidebarRow
            icon={<IconChip icon={<Layers size={13} />} color="swap" size="sm" />}
            label={t("nodeCard.swap")}
            value={
              <span className="km-num text-[13px]">
                {node.swapTotal > 0
                  ? `${node.online ? formatCompactBytes(node.swapUsed) : "—"} / ${formatCompactBytes(node.swapTotal)}`
                  : "—"}
              </span>
            }
          />
          <SidebarRow
            icon={<IconChip icon={<HardDrive size={13} />} color="disk" size="sm" />}
            label={t("nodeCard.disk")}
            value={
              <span className="km-num text-[13px]">
                {node.online ? formatCompactBytes(node.diskUsed) : "—"} /{" "}
                {formatCompactBytes(node.diskTotal)}
              </span>
            }
          />
        </div>
      </div>

      {/* 4. System & Network Card */}
      <div className="km-glass p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <IconChip icon={<Server size={16} />} color="load" size="sm" />
          <h3 className="text-[16px] font-semibold text-[var(--fg)]">
            {text.systemNetwork}
          </h3>
        </div>

        <div>
          <SidebarRow
            icon={<OsIcon os={node.os} size={14} />}
            label={t("nodeCard.os")}
            value={
              <span className="block max-w-[180px] truncate text-[13px]" title={node.os}>
                {node.os || "—"}
              </span>
            }
          />
          <SidebarRow
            icon={<Terminal size={14} />}
            label={text.kernel}
            value={
              <span className="km-mono block max-w-[180px] truncate text-[12px]">
                {node.kernel || "—"}
              </span>
            }
          />
          <SidebarRow
            icon={<Box size={14} />}
            label={text.virtualization}
            value={
              <span className="text-[13px]">
                {[node.rawNode?.virtualization, node.arch]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </span>
            }
          />
          <SidebarRow
            icon={<Shield size={14} />}
            label={text.vendor}
            value={
              <span className="text-[13px]">
                {node.group || node.provider || "—"}
              </span>
            }
          />
          <SidebarRow
            icon={<Globe size={14} />}
            label={text.ipAddress}
            value={
              <div className="inline-flex items-center gap-1.5">
                {node.ip ? (
                  <button
                    type="button"
                    onClick={handleCopyIp}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-[var(--fg)] hover:text-[var(--accent-text)]"
                    title={t("common.copy")}
                  >
                    <span className="km-mono">{node.ip}</span>
                    {copiedIp ? (
                      <Check size={12} className="text-[var(--c-ok-600)]" />
                    ) : (
                      <Copy size={12} className="text-[var(--fg-subtle)]" />
                    )}
                  </button>
                ) : (
                  <span className="text-[13px]">—</span>
                )}
              </div>
            }
          />

          {(hasIpv4 || hasIpv6) && (
            <SidebarRow
              icon={<Network size={14} />}
              label={text.ipStack}
              value={
                <div className="inline-flex items-center gap-1">
                  {hasIpv4 && <Chip color="down">IPv4</Chip>}
                  {hasIpv6 && <Chip color="mem">IPv6</Chip>}
                </div>
              }
            />
          )}

          <SidebarRow
            icon={<Activity size={14} />}
            label={text.connections}
            value={
              <span className="km-num text-[13px]">
                {node.online
                  ? `TCP ${node.tcpConns} · UDP ${node.udpConns}`
                  : "—"}
              </span>
            }
          />
          <SidebarRow
            icon={<Cpu size={14} />}
            label={text.processes}
            value={
              <span className="km-num text-[13px]">
                {node.online ? node.processCount : "—"}
              </span>
            }
          />
        </div>
      </div>
    </aside>
  );
};
