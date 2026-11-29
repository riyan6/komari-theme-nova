import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Box,
  Check,
  Clock,
  Copy,
  Cpu,
  Globe,
} from "lucide-react";
import { Chip, RingGauge, StatusDot } from "@/components/koumei";
import { OsIcon, RegionFlag } from "@/components/status/NodeBadges";
import type { ProbeNode } from "@/lib/noise-types";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { getRegionColor, parseNodeTags } from "@/lib/koumei-tokens";
import {
  formatCompactBytes,
  formatOfflineDuration,
  formatRegionCode,
} from "@/utils/statusFormat";
import { formatUptime } from "@/utils/unitHelper";

export interface InstanceHeroCardProps {
  node: ProbeNode;
}

export const InstanceHeroCard: React.FC<InstanceHeroCardProps> = ({ node }) => {
  const { t } = useTranslation();
  const text = useKoumeiText();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const copyValue = (key: string, value: string) => {
    if (!value) return;
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
      copyTimerRef.current = null;
    }, 1400);
  };

  const regionColor = getRegionColor(node.region);
  const regionCode = formatRegionCode(node.region);
  const customTags = parseNodeTags(node.tags);
  const seenBadges = new Set<string>([regionCode.trim().toLowerCase()]);
  const trimmedGroup = node.group?.trim() ?? "";
  const groupBadge =
    trimmedGroup && !seenBadges.has(trimmedGroup.toLowerCase())
      ? trimmedGroup
      : null;
  if (groupBadge) seenBadges.add(groupBadge.toLowerCase());
  const uniqueTags: string[] = [];
  for (const rawTag of customTags) {
    const trimmed = rawTag.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seenBadges.has(key)) continue;
    seenBadges.add(key);
    uniqueTags.push(trimmed);
  }
  const trafficLimited = node.trafficLimit > 0;
  const trafficPct = trafficLimited
    ? Math.min(100, Math.max(0, node.trafficPercent))
    : 0;
  const uptimeText = node.online ? formatUptime(node.uptime, t) : "—";

  const quickChips: Array<{
    key: string;
    icon: React.ReactNode;
    value: string;
    mono?: boolean;
  }> = [
    ...(node.ip
      ? [{ key: "ip", icon: <Globe size={13} />, value: node.ip, mono: true }]
      : []),
    {
      key: "os",
      icon: <OsIcon os={node.os} size={13} />,
      value: node.os,
    },
    ...(node.rawNode?.virtualization
      ? [
          {
            key: "virt",
            icon: <Box size={13} />,
            value: node.rawNode.virtualization,
          },
        ]
      : []),
    ...(node.arch
      ? [{ key: "arch", icon: <Cpu size={13} />, value: node.arch }]
      : []),
    {
      key: "uptime",
      icon: <Clock size={13} />,
      value: uptimeText,
    },
  ];

  return (
    <section className="km-glass relative overflow-hidden p-5 sm:p-7">
      {/* Subtle 240px top-right region glow (10% alpha) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-[240px] w-[240px] rounded-full"
        style={{
          backgroundColor: regionColor,
          opacity: 0.1,
          filter: "blur(64px)",
        }}
      />

      <div className="relative z-10 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
        {/* Left + Middle Column */}
        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-wrap items-start gap-4">
            {/* 64px Flag Tile */}
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[16px]"
              style={{ backgroundColor: `${regionColor}1a` }}
            >
              <RegionFlag
                region={node.region}
                className="!h-[26px] !w-[36px] !rounded-[4px]"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="truncate text-[24px] font-bold leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-[28px]">
                  {node.name}
                </h1>
                <span className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/70 px-2.5 py-1 text-[12px] font-medium">
                  <StatusDot
                    status={node.online ? "online" : "offline"}
                    size={7}
                  />
                  <span
                    style={{
                      color: node.online
                        ? "var(--c-ok-600)"
                        : "var(--c-danger-600)",
                    }}
                  >
                    {node.online
                      ? t("status.online")
                      : formatOfflineDuration(node.lastSeen, t)}
                  </span>
                </span>
              </div>

              {/* Badges row: region, group, custom tags (deduplicated) */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Chip customColor={regionColor}>{regionCode}</Chip>
                {groupBadge && <Chip color="load">{groupBadge}</Chip>}
                {uniqueTags.map((tag) => (
                  <Chip key={tag} color="mem">
                    {tag}
                  </Chip>
                ))}
              </div>
            </div>
          </div>

          {/* Middle: Click-to-copy Quick Info Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {quickChips.map((item) => {
              const isCopied = copiedKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => copyValue(item.key, item.value)}
                  className="group inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/65 px-2.5 text-[12px] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                  title={t("common.copy")}
                >
                  <span className="shrink-0 text-[var(--fg-subtle)] group-hover:text-[var(--fg)]">
                    {item.icon}
                  </span>
                  <span
                    className={
                      item.mono
                        ? "km-mono font-medium text-[var(--fg)]"
                        : "font-medium text-[var(--fg)]"
                    }
                  >
                    {isCopied ? text.copied : item.value}
                  </span>
                  {isCopied ? (
                    <Check size={11} className="text-[var(--c-ok-600)]" />
                  ) : (
                    <Copy
                      size={11}
                      className="opacity-0 transition-opacity group-hover:opacity-60"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Four 96px RingGauges (2x2 on mobile, 4-col on sm+) */}
        <div className="grid shrink-0 grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5">
          {/* CPU */}
          <div className="flex flex-col items-center gap-1.5 text-center">
            <RingGauge
              value={node.cpu}
              size={96}
              stroke={7}
              color="cpu"
              muted={!node.online}
            />
            <div>
              <div className="text-[12px] font-medium text-[var(--fg-muted)]">
                {t("admin.nodeDetail.cpu")}
              </div>
              <div className="km-num text-[11px] font-normal text-[var(--fg-subtle)]">
                {node.cores}C · {node.online ? node.load1.toFixed(2) : "—"}
              </div>
            </div>
          </div>

          {/* Memory */}
          <div className="flex flex-col items-center gap-1.5 text-center">
            <RingGauge
              value={node.mem}
              size={96}
              stroke={7}
              color="mem"
              muted={!node.online}
            />
            <div>
              <div className="text-[12px] font-medium text-[var(--fg-muted)]">
                {t("nodeCard.ram")}
              </div>
              <div className="km-num text-[11px] font-normal text-[var(--fg-subtle)]">
                {node.online ? formatCompactBytes(node.memUsed) : "—"} /{" "}
                {formatCompactBytes(node.memTotal)}
              </div>
            </div>
          </div>

          {/* Disk */}
          <div className="flex flex-col items-center gap-1.5 text-center">
            <RingGauge
              value={node.disk}
              size={96}
              stroke={7}
              color="disk"
              muted={!node.online}
            />
            <div>
              <div className="text-[12px] font-medium text-[var(--fg-muted)]">
                {t("nodeCard.disk")}
              </div>
              <div className="km-num text-[11px] font-normal text-[var(--fg-subtle)]">
                {node.online ? formatCompactBytes(node.diskUsed) : "—"} /{" "}
                {formatCompactBytes(node.diskTotal)}
              </div>
            </div>
          </div>

          {/* Traffic */}
          <div className="flex flex-col items-center gap-1.5 text-center">
            {trafficLimited ? (
              <RingGauge
                value={trafficPct}
                size={96}
                stroke={7}
                color="traffic"
              />
            ) : (
              <RingGauge
                value={0}
                size={96}
                stroke={7}
                color="traffic"
                disableThresholds
                center={
                  <span className="km-display-num text-[26px] leading-none text-[var(--c-traffic-600)]">
                    ∞
                  </span>
                }
              />
            )}
            <div>
              <div className="text-[12px] font-medium text-[var(--fg-muted)]">
                {text.traffic}
              </div>
              <div className="km-num text-[11px] font-normal text-[var(--fg-subtle)]">
                {trafficLimited
                  ? `${formatCompactBytes(node.trafficUsed)} / ${formatCompactBytes(node.trafficLimit)}`
                  : `${formatCompactBytes(node.total)} / ∞`}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
