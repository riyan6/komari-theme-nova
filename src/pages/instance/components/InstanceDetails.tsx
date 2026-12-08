import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpDown, Check, Copy, Server, Wallet } from "lucide-react";
import { IconChip } from "@/components/koumei";
import type { NodePingPreview } from "@/hooks/useFleetMetrics";
import { useKoumeiText } from "@/lib/koumei-i18n";
import type { ProbeNode } from "@/lib/noise-types";
import { toCnyAmount } from "@/utils/currency";
import { formatBillingInfo, parseValidExpiryDate } from "@/utils/statusFormat";
import { formatBytes } from "@/utils/unitHelper";

interface InstanceDetailsProps {
  node: ProbeNode;
  cnyRates: Record<string, number>;
  todayTraffic: { down: number | null; up: number | null };
  pingPreview: NodePingPreview | null;
}

const SectionTitle: React.FC<{
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ icon, children, className }) => (
  <h2
    className={`flex items-center gap-2 text-[15px] font-semibold text-[var(--fg)] ${className ?? ""}`}
  >
    {icon}
    <span className="truncate">{children}</span>
  </h2>
);

const DetailRow: React.FC<{
  label: React.ReactNode;
  children: React.ReactNode;
}> = ({ label, children }) => (
  <div className="flex items-start justify-between gap-4 border-b border-dashed border-[var(--border)] py-2.5 last:border-b-0">
    <dt className="shrink-0 text-[13px] leading-5 text-[var(--fg-muted)]">
      {label}
    </dt>
    <dd className="m-0 min-w-0 text-right text-[13px] font-medium leading-5 text-[var(--fg)] [overflow-wrap:anywhere]">
      {children}
    </dd>
  </div>
);

export const InstanceDetails: React.FC<InstanceDetailsProps> = ({
  node,
  cnyRates,
  todayTraffic,
  pingPreview,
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
  const usdRate =
    typeof cnyRates.USD === "number" && cnyRates.USD > 0
      ? cnyRates.USD
      : 7.2;
  const priceUsd = priceCny > 0 ? priceCny / usdRate : null;
  const remainingValueCny =
    priceCny > 0 &&
    node.billingCycle > 0 &&
    node.daysLeft !== null &&
    node.daysLeft > 0
      ? priceCny * Math.min(1, node.daysLeft / node.billingCycle)
      : null;
  const remainingValueUsd =
    remainingValueCny !== null ? remainingValueCny / usdRate : null;

  const expiryDate = parseValidExpiryDate(node.expiredAt);
  const expiryText = expiryDate ? expiryDate.toISOString().slice(0, 10) : null;

  const renewalText =
    [
      billing.priceText,
      priceCny > 0 && priceUsd !== null
        ? `(≈ ¥${priceCny.toFixed(2)} · US$${priceUsd.toFixed(2)})`
        : null,
      expiryText ? `${expiryText} ${text.expiresOn}` : null,
    ]
      .filter(Boolean)
      .join(" · ") || "—";

  const remainingValueText =
    [
      remainingValueCny !== null
        ? `¥${remainingValueCny.toFixed(2)}`
        : null,
      remainingValueUsd !== null
        ? `US$${remainingValueUsd.toFixed(2)}`
        : null,
      billing.remainText,
    ]
      .filter(Boolean)
      .join(" · ") || "—";

  const systemText =
    [node.os, node.kernel].filter(Boolean).join(" · ") || "—";
  const cpuText = node.cpuModel
    ? `${node.cpuModel} × ${node.cores}`
    : `${node.cores} C`;
  const memoryDiskText = `${formatBytes(node.memTotal)} / ${formatBytes(node.diskTotal)}`;
  const architectureText =
    [node.arch, t("instanceDetails.processes", { count: node.processCount })]
      .filter(Boolean)
      .join(" · ") || "—";
  const loadText = node.online
    ? [node.load1, node.load5, node.load15]
        .map((value) => value.toFixed(2))
        .join(" · ")
    : "—";
  const swapConnectionsText =
    [
      node.swapTotal > 0
        ? `${formatBytes(node.swapUsed)} / ${formatBytes(node.swapTotal)}`
        : null,
      node.online ? `TCP ${node.tcpConns}` : null,
      node.online ? `UDP ${node.udpConns}` : null,
    ]
      .filter(Boolean)
      .join(" · ") || "—";

  const todayTrafficText =
    todayTraffic.down === null && todayTraffic.up === null
      ? "—"
      : `↓ ${
          todayTraffic.down !== null
            ? formatBytes(todayTraffic.down)
            : "—"
        } · ↑ ${
          todayTraffic.up !== null ? formatBytes(todayTraffic.up) : "—"
        }`;
  const currentTrafficText =
    node.trafficLimit > 0
      ? `${formatBytes(node.trafficUsed)} / ${formatBytes(node.trafficLimit)}`
      : `${formatBytes(node.total)} · ${text.unlimited}`;
  const totalTrafficText = `↓ ${formatBytes(node.totalDown)} · ↑ ${formatBytes(node.totalUp)}`;
  const latencyText = pingPreview?.targets.length
    ? pingPreview.targets
        .map((target) => {
          const ms = target.latestMs ?? target.avgMs;
          return `${target.name} ${
            ms !== null ? `${Math.round(ms)} ms` : "—"
          }`;
        })
        .join(" · ")
    : "—";

  return (
    <section
      id="details"
      aria-label={text.detailsSection}
      className="km-glass min-w-0 scroll-mt-24 p-4 md:p-5 lg:p-6"
    >
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-0">
        <div className="min-w-0 lg:pr-8">
          <SectionTitle
            icon={<IconChip icon={<Server size={15} />} color="load" size="sm" />}
          >
            {t("instanceDetails.machine")}
          </SectionTitle>
          <dl className="mt-2">
            <DetailRow label={t("instanceDetails.system")}>
              {systemText}
            </DetailRow>
            <DetailRow label={t("admin.nodeDetail.cpu")}>{cpuText}</DetailRow>
            <DetailRow label={t("instanceDetails.memoryDisk")}>
              {memoryDiskText}
            </DetailRow>
            <DetailRow label={t("admin.nodeDetail.arch")}>
              {architectureText}
            </DetailRow>
            <DetailRow label={t("status.th_load")}>{loadText}</DetailRow>
            <DetailRow label={t("instanceDetails.swapConnections")}>
              {swapConnectionsText}
            </DetailRow>
            <DetailRow label={t("admin.nodeDetail.ipAddress")}>
              {node.ip ? (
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
              ) : (
                "—"
              )}
            </DetailRow>
          </dl>
        </div>

        <div className="min-w-0 border-t border-[var(--border)] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <SectionTitle
            icon={
              <IconChip
                icon={<ArrowUpDown size={15} />}
                color="traffic"
                size="sm"
              />
            }
          >
            {text.traffic}
          </SectionTitle>
          <dl className="mt-2">
            <DetailRow label={t("instanceDetails.todayTraffic")}>
              {todayTrafficText}
            </DetailRow>
            <DetailRow label={t("instanceDetails.currentTraffic")}>
              {currentTrafficText}
            </DetailRow>
            <DetailRow label={t("instanceDetails.cumulativeTraffic")}>
              {totalTrafficText}
            </DetailRow>
            <DetailRow label={t("nodeCard.ping")}>{latencyText}</DetailRow>
          </dl>

          <SectionTitle
            className="mt-7"
            icon={<IconChip icon={<Wallet size={15} />} color="price" size="sm" />}
          >
            {t("instanceDetails.fee")}
          </SectionTitle>
          <dl className="mt-2">
            <DetailRow label={t("instanceDetails.renewal")}>
              {renewalText}
            </DetailRow>
            <DetailRow label={text.remainingValue}>
              {remainingValueText}
            </DetailRow>
          </dl>
        </div>
      </div>
    </section>
  );
};
