import React, { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Box,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Cpu,
  Globe,
  HardDrive,
  Layers,
  MemoryStick,
  Network,
  Server,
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
import { formatBytes, formatUptime } from "@/utils/unitHelper";

interface InstanceDetailsProps {
  node: ProbeNode;
  cnyRates: Record<string, number>;
  peak24h: { down: number | null; up: number | null };
}

const DetailCard: React.FC<{
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, icon, children }) => {
  const contentId = useId();
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="km-glass min-w-0 px-3 md:p-4">
      <h2 className="text-[16px] font-semibold text-[var(--fg)]">
        <span className="mb-2 hidden items-center gap-2.5 md:flex">
          {icon}
          {title}
        </span>
        <button
          type="button"
          aria-controls={contentId}
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
          className="flex min-h-12 w-full cursor-pointer items-center gap-2.5 text-left md:hidden"
        >
          {icon}
          <span className="flex-1">{title}</span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={cn(
              "shrink-0 text-[var(--fg-muted)] motion-safe:transition-transform",
              expanded && "rotate-180",
            )}
          />
        </button>
      </h2>
      <div id={contentId} className={expanded ? "pb-3 md:pb-0" : "hidden md:block"}>
        {children}
      </div>
    </section>
  );
};

const DetailRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}> = ({ icon, label, value }) => (
  <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] py-1.5 last:border-b-0">
    <dt className="inline-flex max-w-[52%] shrink-0 items-center gap-1.5 text-[13px] text-[var(--fg-muted)]">
      <span aria-hidden="true" className="shrink-0 text-[var(--fg-subtle)]">{icon}</span>
      <span className="min-w-0">{label}</span>
    </dt>
    <dd className="m-0 min-w-0 text-right text-[13px] font-medium text-[var(--fg)] [overflow-wrap:anywhere]">
      {value}
    </dd>
  </div>
);

export const InstanceDetails: React.FC<InstanceDetailsProps> = ({
  node,
  cnyRates,
  peak24h,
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
    <section
      id="details"
      aria-label={text.detailsSection}
      className="grid min-w-0 grid-cols-1 gap-2 scroll-mt-24 md:grid-cols-2 md:gap-4 lg:grid-cols-4"
    >
      <DetailCard
        title={text.traffic}
        icon={<IconChip icon={<ArrowUpDown size={16} />} color="traffic" size="sm" />}
      >
        <div className="space-y-1.5 border-b border-[var(--border)] pb-2">
          <div className="km-num text-[16px] font-semibold text-[var(--fg)]">
            {trafficLimited
              ? `${formatCompactBytes(node.trafficUsed)} / ${formatCompactBytes(node.trafficLimit)}`
              : `${formatCompactBytes(node.total)} / ∞`}
          </div>
          {trafficLimited ? (
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--track)]">
              <div
                className="h-full rounded-full motion-safe:transition-[width,background-color] motion-safe:duration-200"
                style={{
                  width: `${trafficPct}%`,
                  background: `linear-gradient(90deg, ${METRIC_CSS_VARS[trafficColor].main}, ${METRIC_CSS_VARS[trafficColor].strong})`,
                }}
              />
            </div>
          ) : (
            <div className="km-bar-unlimited h-2 rounded-full" />
          )}
        </div>

        <dl>
          <DetailRow
            icon={<ArrowDown size={14} />}
            label={`${text.cumulative} ↓`}
            value={
              <span className="km-num text-[var(--c-down-600)]">
                {formatBytes(node.totalDown)}
              </span>
            }
          />
          <DetailRow
            icon={<ArrowUp size={14} />}
            label={`${text.cumulative} ↑`}
            value={
              <span className="km-num text-[var(--c-up-600)]">
                {formatBytes(node.totalUp)}
              </span>
            }
          />
          <DetailRow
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
          <DetailRow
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
        </dl>
      </DetailCard>

      <DetailCard
        title={text.billing}
        icon={<IconChip icon={<Wallet size={16} />} color="price" size="sm" />}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2">
          <div className="min-w-0">
            <div className="text-[13px] text-[var(--fg-muted)]">
              {expiryDate ? text.expiresOn : text.remainingTime}
            </div>
            <div className="km-num mt-0.5 text-[16px] leading-tight text-[var(--fg)]">
              {expiryDate
                ? expiryDate.toISOString().slice(0, 10)
                : billing.remainText ?? "—"}
            </div>
          </div>

          <RingGauge
            value={cycleRatioPct}
            size={52}
            stroke={5.5}
            color={cycleColor}
            disableThresholds
            center={
              <span className="km-num text-[13px] font-bold text-[var(--fg)]">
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

        <dl>
          <DetailRow
            icon={<Wallet size={14} />}
            label={text.nodePrice}
            value={<span className="km-num">{billing.priceText ?? "—"}</span>}
          />
          <DetailRow
            icon={<Calendar size={14} />}
            label={text.monthlyAvg}
            value={
              <span className="km-num">
                {monthlyAvgCny !== null ? `¥${monthlyAvgCny.toFixed(2)}` : "—"}
              </span>
            }
          />
          <DetailRow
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
        </dl>
      </DetailCard>

      <DetailCard
        title={text.hardware}
        icon={<IconChip icon={<Cpu size={16} />} color="cpu" size="sm" />}
      >
        <dl>
          <DetailRow
            icon={<IconChip icon={<Cpu size={13} />} color="cpu" size="sm" />}
            label={t("admin.nodeDetail.cpu")}
            value={
              <span>
                {node.cpuModel ? `${node.cpuModel} · ${node.cores}C` : `${node.cores}C`}
              </span>
            }
          />

          {rawScore !== null && Number.isFinite(rawScore) && (
            <DetailRow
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

          <DetailRow
            icon={<IconChip icon={<MemoryStick size={13} />} color="mem" size="sm" />}
            label={t("nodeCard.ram")}
            value={
              <span className="km-num text-[13px]">
                {node.online ? formatCompactBytes(node.memUsed) : "—"} /{" "}
                {formatCompactBytes(node.memTotal)}
              </span>
            }
          />
          <DetailRow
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
          <DetailRow
            icon={<IconChip icon={<HardDrive size={13} />} color="disk" size="sm" />}
            label={t("nodeCard.disk")}
            value={
              <span className="km-num text-[13px]">
                {node.online ? formatCompactBytes(node.diskUsed) : "—"} /{" "}
                {formatCompactBytes(node.diskTotal)}
              </span>
            }
          />
        </dl>
      </DetailCard>

      <DetailCard
        title={text.systemNetwork}
        icon={<IconChip icon={<Server size={16} />} color="load" size="sm" />}
      >
        <dl>
          <DetailRow
            icon={<OsIcon os={node.os} size={14} />}
            label={t("nodeCard.os")}
            value={node.os || "—"}
          />
          <DetailRow
            icon={<Terminal size={14} />}
            label={text.kernel}
            value={<span className="km-num">{node.kernel || "—"}</span>}
          />
          <DetailRow
            icon={<Box size={14} />}
            label={text.virtualization}
            value={[node.rawNode?.virtualization, node.arch].filter(Boolean).join(" · ") || "—"}
          />
          <DetailRow
            icon={<Clock size={14} />}
            label={t("nodeCard.uptime")}
            value={<span className="km-num">{node.online ? formatUptime(node.uptime, t) : "—"}</span>}
          />
          {(hasIpv4 || hasIpv6) && (
            <DetailRow
              icon={<Network size={14} />}
              label={text.ipStack}
              value={
                <div className="inline-flex flex-wrap justify-end gap-1">
                  {hasIpv4 && <Chip color="down">IPv4</Chip>}
                  {hasIpv6 && <Chip color="mem">IPv6</Chip>}
                </div>
              }
            />
          )}
          <DetailRow
            icon={<Globe size={14} />}
            label={text.ipAddress}
            value={
              node.ip ? (
                <button
                  type="button"
                  onClick={handleCopyIp}
                  className="inline-flex min-w-0 max-w-full cursor-pointer items-center justify-end gap-1.5 text-right text-[13px] text-[var(--fg)] hover:text-[var(--accent-text)]"
                  title={t("common.copy")}
                >
                  <span className="km-num min-w-0">{node.ip}</span>
                  {copiedIp ? (
                    <Check size={12} className="shrink-0 text-[var(--c-ok-600)]" />
                  ) : (
                    <Copy size={12} className="shrink-0 text-[var(--fg-subtle)]" />
                  )}
                </button>
              ) : "—"
            }
          />
        </dl>
      </DetailCard>
    </section>
  );
};
