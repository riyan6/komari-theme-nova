import React from "react";
import { useTranslation } from "react-i18next";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Wallet,
} from "lucide-react";
import {
  AnimatedNumber,
  AreaMini,
  Chip,
  IconChip,
  RingGauge,
  StatusDot,
} from "@/components/koumei";
import type { FleetMetricsSummary } from "@/hooks/useFleetMetrics";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { formatCompactBytes, formatCompactSpeed } from "@/utils/statusFormat";
import { formatBytes, formatSpeed } from "@/utils/unitHelper";

export interface StatusHeroProps {
  fleet: FleetMetricsSummary;
  selectedRegion: string;
  hoveredRegion: string | null;
  onSelectRegion: (region: string) => void;
  onHoverRegion: (region: string | null) => void;
  toolbar?: React.ReactNode;
}

export const StatusHero: React.FC<StatusHeroProps> = ({
  fleet,
  selectedRegion,
  hoveredRegion,
  onSelectRegion,
  onHoverRegion,
  toolbar,
}) => {
  const { t } = useTranslation();
  const text = useKoumeiText();

  const onlinePct =
    fleet.totalCount > 0 ? (fleet.onlineCount / fleet.totalCount) * 100 : 0;
  const offlinePct =
    fleet.totalCount > 0 ? (fleet.offlineCount / fleet.totalCount) * 100 : 0;
  const hasOffline = fleet.offlineCount > 0;
  const allOffline = fleet.totalCount > 0 && fleet.onlineCount === 0;

  const downRatioPct =
    fleet.totalTraffic > 0 ? (fleet.trafficDown / fleet.totalTraffic) * 100 : 50;
  const upRatioPct = fleet.totalTraffic > 0 ? 100 - downRatioPct : 50;

  const maxLegendRegions = 4;
  const visibleLegendRegions = fleet.regionStats.slice(0, maxLegendRegions);
  const overflowLegendRegions = fleet.regionStats.slice(maxLegendRegions);

  return (
    <section className="grid grid-cols-1 gap-4 xl:grid-cols-[296px_minmax(0,1fr)] 2xl:grid-cols-[320px_minmax(0,1fr)]">
      {/* Left Column: Compact Node Overview Card (auto-stretches flush with right column) */}
      <div className="km-glass flex h-full flex-col justify-between gap-2.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <IconChip
              icon={<Activity size={15} />}
              color={allOffline ? "danger" : "ok"}
              size="sm"
            />
            <h2 className="truncate whitespace-nowrap text-[15px] font-semibold text-[var(--fg)]">
              {text.fleetOverview}
            </h2>
          </div>
          {fleet.totalCount > 0 && (
            <span className="km-num shrink-0 whitespace-nowrap text-[12px] text-[var(--fg-muted)]">
              {Math.round(onlinePct)}%
            </span>
          )}
        </div>

        {/* Center 96px Dual-Segment Ring + 3 Inline Stats */}
        <div className="flex items-center justify-between gap-3">
          <RingGauge
            value={onlinePct}
            size={96}
            stroke={7.5}
            color="ok"
            secondaryValue={offlinePct}
            secondaryColor="danger"
            disableThresholds
            center={
              <span className="km-display-num whitespace-nowrap text-[21px] leading-none text-[var(--fg)]">
                {fleet.onlineCount}/{fleet.totalCount}
              </span>
            }
            sublabel={
              <span
                className="whitespace-nowrap text-[10.5px] font-medium"
                style={{
                  color: hasOffline
                    ? "var(--c-danger-600)"
                    : "var(--c-ok-600)",
                }}
              >
                {hasOffline
                  ? text.offlineNodesCount(fleet.offlineCount)
                  : text.allOnline}
              </span>
            }
          />

          <div className="flex min-w-0 flex-1 flex-col gap-2 text-[12px]">
            <div className="flex items-center justify-between gap-2 whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                <StatusDot status="online" size={7} />
                <span>{t("status.online")}</span>
              </span>
              <strong className="km-num text-[var(--fg)]">
                {fleet.onlineCount}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-2 whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                <StatusDot status="offline" size={7} />
                <span
                  style={{
                    color: hasOffline ? "var(--c-danger-600)" : undefined,
                  }}
                >
                  {text.offline}
                </span>
              </span>
              <strong
                className="km-num"
                style={{
                  color: hasOffline ? "var(--c-danger-600)" : "var(--fg)",
                }}
              >
                {fleet.offlineCount}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-2 whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                <span
                  aria-hidden="true"
                  className="inline-block h-[7px] w-[7px] shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      fleet.expiringCount > 0
                        ? "var(--c-warn)"
                        : "var(--fg-subtle)",
                    opacity: fleet.expiringCount > 0 ? 1 : 0.35,
                  }}
                />
                <span>{text.expiringSoon}</span>
              </span>
              <Chip
                color={fleet.expiringCount > 0 ? "warn" : "neutral"}
                className="h-5 px-1.5 text-[11px]"
              >
                <span className="km-num">{fleet.expiringCount}</span>
              </Chip>
            </div>
          </div>
        </div>

        {/* Bottom Region Distribution Bar + Single-line Legend */}
        <div className="space-y-1.5 border-t border-[var(--border)] pt-2">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--track)]">
            {fleet.regionStats.map((region) => {
              const pct =
                fleet.totalCount > 0
                  ? (region.count / fleet.totalCount) * 100
                  : 0;
              const isHighlighted =
                hoveredRegion === region.code || selectedRegion === region.code;
              const dimmed =
                (hoveredRegion !== null && hoveredRegion !== region.code) ||
                (selectedRegion !== "all" &&
                  hoveredRegion === null &&
                  selectedRegion !== region.code);

              return (
                <button
                  key={region.code}
                  type="button"
                  title={`${region.code}: ${region.count}`}
                  onMouseEnter={() => onHoverRegion(region.code)}
                  onMouseLeave={() => onHoverRegion(null)}
                  onClick={() =>
                    onSelectRegion(
                      selectedRegion === region.code ? "all" : region.code,
                    )
                  }
                  className="h-full cursor-pointer transition-opacity duration-150 first:rounded-l-full last:rounded-r-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: region.color,
                    opacity: dimmed ? 0.35 : isHighlighted ? 1 : 0.88,
                  }}
                  aria-label={`${region.code}: ${region.count}`}
                />
              );
            })}
          </div>

          {fleet.regionStats.length > 0 && (
            <div className="flex items-center justify-between gap-1.5 overflow-hidden whitespace-nowrap text-[11px] text-[var(--fg-muted)]">
              <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                {visibleLegendRegions.map((region) => {
                  const isActive =
                    hoveredRegion === region.code ||
                    selectedRegion === region.code;
                  return (
                    <button
                      key={region.code}
                      type="button"
                      onMouseEnter={() => onHoverRegion(region.code)}
                      onMouseLeave={() => onHoverRegion(null)}
                      onClick={() =>
                        onSelectRegion(
                          selectedRegion === region.code ? "all" : region.code,
                        )
                      }
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded px-1 py-0.5 transition-colors ${
                        isActive
                          ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)]"
                          : "hover:text-[var(--fg)]"
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: region.color }}
                      />
                      <span>{region.code}</span>
                      <span className="km-num text-[var(--fg-subtle)]">
                        {region.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {overflowLegendRegions.length > 0 && (
                <span
                  title={overflowLegendRegions
                    .map((r) => `${r.code}: ${r.count}`)
                    .join(" · ")}
                  className="km-num shrink-0 rounded bg-[var(--track)] px-1.5 py-0.5 text-[10px] text-[var(--fg-muted)]"
                >
                  +{overflowLegendRegions.length}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Top 4-Card Row + Bottom Toolbar Card */}
      <div className="flex min-w-0 flex-col gap-4">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {/* 1. Live Download ↓ */}
          <div className="km-glass flex h-[108px] flex-col justify-between p-3.5">
            <div className="flex items-center gap-2 min-w-0">
              <IconChip icon={<ArrowDown size={14} />} color="down" size="sm" />
              <span className="truncate whitespace-nowrap text-[12px] font-medium text-[var(--fg-muted)]">
                {text.liveDown}
              </span>
            </div>

            <div className="flex items-baseline whitespace-nowrap">
              <AnimatedNumber
                value={formatSpeed(fleet.speedDown)}
                className="km-display-num text-[22px] sm:text-[24px] leading-none text-[var(--fg)]"
              />
            </div>

            <AreaMini
              data={fleet.downSeries}
              color="down"
              areaOpacity={0.11}
              height={28}
              formatValue={(v) => formatCompactSpeed(v)}
            />
          </div>

          {/* 2. Live Upload ↑ */}
          <div className="km-glass flex h-[108px] flex-col justify-between p-3.5">
            <div className="flex items-center gap-2 min-w-0">
              <IconChip icon={<ArrowUp size={14} />} color="up" size="sm" />
              <span className="truncate whitespace-nowrap text-[12px] font-medium text-[var(--fg-muted)]">
                {text.liveUp}
              </span>
            </div>

            <div className="flex items-baseline whitespace-nowrap">
              <AnimatedNumber
                value={formatSpeed(fleet.speedUp)}
                className="km-display-num text-[22px] sm:text-[24px] leading-none text-[var(--fg)]"
              />
            </div>

            <AreaMini
              data={fleet.upSeries}
              color="up"
              areaOpacity={0.11}
              height={28}
              formatValue={(v) => formatCompactSpeed(v)}
            />
          </div>

          {/* 3. Total Traffic */}
          <div className="km-glass flex h-[108px] flex-col justify-between p-3.5">
            <div className="flex items-center gap-2 min-w-0">
              <IconChip
                icon={<ArrowUpDown size={14} />}
                color="traffic"
                size="sm"
              />
              <span className="truncate whitespace-nowrap text-[12px] font-medium text-[var(--fg-muted)]">
                {text.totalTraffic}
              </span>
            </div>

            <div className="whitespace-nowrap">
              <AnimatedNumber
                value={formatBytes(fleet.totalTraffic)}
                className="km-display-num text-[22px] sm:text-[24px] leading-none text-[var(--fg)]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 whitespace-nowrap text-[11px]">
                <span className="km-num truncate text-[var(--c-down-600)]">
                  ↓ {formatCompactBytes(fleet.trafficDown)}
                </span>
                <span className="km-num truncate text-[var(--c-up-600)]">
                  ↑ {formatCompactBytes(fleet.trafficUp)}
                </span>
              </div>
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${downRatioPct}%`,
                    backgroundColor: "var(--c-down)",
                  }}
                />
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${upRatioPct}%`,
                    backgroundColor: "var(--c-up)",
                  }}
                />
              </div>
            </div>
          </div>

          {/* 4. Monthly Cost */}
          <div className="km-glass flex h-[108px] flex-col justify-between p-3.5">
            <div className="flex items-center gap-2 min-w-0">
              <IconChip icon={<Wallet size={14} />} color="price" size="sm" />
              <span className="truncate whitespace-nowrap text-[12px] font-medium text-[var(--fg-muted)]">
                {text.monthlyCost}
              </span>
            </div>

            <div className="whitespace-nowrap">
              <AnimatedNumber
                value={`¥${fleet.monthlyCost.toFixed(2)}`}
                className="km-display-num text-[22px] sm:text-[24px] leading-none text-[var(--fg)]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 whitespace-nowrap text-[11px] text-[var(--fg-muted)]">
              <span className="truncate">
                {text.yearlyCost}{" "}
                <strong className="km-num text-[var(--fg)]">
                  ¥{fleet.yearlyCost.toFixed(0)}
                </strong>
              </span>
              <span className="truncate">
                {text.remainingValue}{" "}
                <strong className="km-num text-[var(--c-price-600)]">
                  ¥{fleet.remainingValue.toFixed(0)}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {toolbar && (
          <div className="min-w-0 flex-1 flex flex-col">{toolbar}</div>
        )}
      </div>
    </section>
  );
};
