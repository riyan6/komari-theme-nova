import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowDownUp,
  Clock,
  Flame,
  LayoutGrid,
  List,
  Search,
  WifiOff,
  X,
} from "lucide-react";
import { RegionFlag } from "./NodeBadges";
import type { RegionStatItem } from "@/hooks/useFleetMetrics";
import { useKoumeiText } from "@/lib/koumei-i18n";

export type StatusViewMode = "card" | "table";
export type StatusSortKey =
  | "default"
  | "topTraffic"
  | "peak"
  | "name"
  | "region"
  | "cpu"
  | "mem"
  | "disk"
  | "traffic"
  | "speed"
  | "load"
  | "billing"
  | "uptime";
export type StatusSortDir = "asc" | "desc";
export type SmartFilterKey =
  | "all"
  | "offline"
  | "packetLoss"
  | "highLoad"
  | "expiring";

export interface StatusToolbarProps {
  regionStats: RegionStatItem[];
  totalCount: number;
  selectedRegion: string;
  hoveredRegion: string | null;
  onSelectRegion: (region: string) => void;
  onHoverRegion: (region: string | null) => void;
  smartFilter: SmartFilterKey;
  onSelectSmartFilter: (key: SmartFilterKey) => void;
  smartCounts: {
    offline: number;
    packetLoss: number;
    highLoad: number;
    expiring: number;
  };
  query: string;
  setQuery: (query: string) => void;
  sortKey: StatusSortKey;
  sortDir: StatusSortDir;
  onSelectSortKey: (key: StatusSortKey) => void;
  onToggleSortDir: () => void;
  viewMode: StatusViewMode;
  setViewMode: (mode: StatusViewMode) => void;
}

export const StatusToolbar: React.FC<StatusToolbarProps> = ({
  regionStats,
  totalCount,
  selectedRegion,
  hoveredRegion,
  onSelectRegion,
  onHoverRegion,
  smartFilter,
  onSelectSmartFilter,
  smartCounts,
  query,
  setQuery,
  sortKey,
  sortDir,
  onSelectSortKey,
  onToggleSortDir,
  viewMode,
  setViewMode,
}) => {
  const { t } = useTranslation();
  const text = useKoumeiText();
  const reducedMotion = useReducedMotion();

  const sortOptions: { key: StatusSortKey; label: string }[] = [
    { key: "default", label: t("status.sort_default") },
    { key: "topTraffic", label: text.topTraffic },
    { key: "peak", label: text.peak },
    { key: "cpu", label: t("status.sort_cpu") },
    { key: "mem", label: t("status.sort_mem") },
    { key: "disk", label: t("status.sort_disk") },
    { key: "traffic", label: t("status.sort_traffic") },
    { key: "speed", label: t("status.sort_speed") },
    { key: "load", label: t("status.sort_load") },
    { key: "billing", label: t("status.sort_billing") },
    { key: "uptime", label: t("status.sort_uptime") },
    { key: "name", label: t("status.sort_name") },
    { key: "region", label: t("status.sort_region") },
  ];

  const smartButtons: Array<{
    key: Exclude<SmartFilterKey, "all">;
    label: string;
    icon: React.ReactNode;
    count: number;
    inactiveTintClass: string;
    activeBg: string;
    activeText: string;
    activeBorder: string;
  }> = [
    {
      key: "offline",
      label: text.offline,
      icon: (
        <WifiOff
          size={13}
          className={
            smartCounts.offline > 0
              ? "text-[var(--c-danger-600)]"
              : "text-[var(--fg-subtle)]"
          }
        />
      ),
      count: smartCounts.offline,
      inactiveTintClass:
        smartCounts.offline > 0 ? "text-[var(--c-danger-600)]" : "",
      activeBg: "var(--c-danger-50)",
      activeText: "var(--c-danger-600)",
      activeBorder: "rgba(239, 68, 68, 0.32)",
    },
    {
      key: "packetLoss",
      label: text.packetLossFilter,
      icon: (
        <AlertTriangle
          size={13}
          className={
            smartCounts.packetLoss > 0
              ? "text-[var(--c-warn-600)]"
              : "text-[var(--fg-subtle)]"
          }
        />
      ),
      count: smartCounts.packetLoss,
      inactiveTintClass:
        smartCounts.packetLoss > 0 ? "text-[var(--c-warn-600)]" : "",
      activeBg: "var(--c-warn-50)",
      activeText: "var(--c-warn-600)",
      activeBorder: "rgba(249, 115, 22, 0.32)",
    },
    {
      key: "highLoad",
      label: text.highLoad,
      icon: (
        <Flame
          size={13}
          className={
            smartCounts.highLoad > 0
              ? "text-[var(--c-warn-600)]"
              : "text-[var(--fg-subtle)]"
          }
        />
      ),
      count: smartCounts.highLoad,
      inactiveTintClass:
        smartCounts.highLoad > 0 ? "text-[var(--c-warn-600)]" : "",
      activeBg: "var(--c-warn-50)",
      activeText: "var(--c-warn-600)",
      activeBorder: "rgba(249, 115, 22, 0.32)",
    },
    {
      key: "expiring",
      label: text.expiringSoon,
      icon: (
        <Clock
          size={13}
          className={
            smartCounts.expiring > 0
              ? "text-[var(--c-warn-600)]"
              : "text-[var(--fg-subtle)]"
          }
        />
      ),
      count: smartCounts.expiring,
      inactiveTintClass:
        smartCounts.expiring > 0 ? "text-[var(--c-warn-600)]" : "",
      activeBg: "var(--c-warn-50)",
      activeText: "var(--c-warn-600)",
      activeBorder: "rgba(249, 115, 22, 0.32)",
    },
  ];

  const viewModes: Array<{
    key: StatusViewMode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { key: "card", label: text.viewCard, icon: <LayoutGrid size={13} /> },
    { key: "table", label: text.viewTable, icon: <List size={13} /> },
  ];

  const renderRegionChips = () => (
    <div className="km-no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto">
      <button
        type="button"
        onClick={() => onSelectRegion("all")}
        className={`relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-[12px] transition-colors ${
          selectedRegion === "all"
            ? "font-semibold text-[var(--fg)]"
            : "font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
        }`}
      >
        {selectedRegion === "all" && (
          <motion.span
            layoutId={reducedMotion ? undefined : "koumei-region-chip"}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="absolute inset-0 rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-[var(--shadow-pill)]"
          />
        )}
        <span className="relative z-10">{t("common.all")}</span>
        <span className="km-num relative z-10 text-[11px] text-[var(--fg-muted)]">
          {totalCount}
        </span>
      </button>

      {regionStats.map((region) => {
        const isSelected = selectedRegion === region.code;
        const isHoveredFromHero = hoveredRegion === region.code;

        return (
          <button
            key={region.code}
            type="button"
            onMouseEnter={() => onHoverRegion(region.code)}
            onMouseLeave={() => onHoverRegion(null)}
            onClick={() => onSelectRegion(isSelected ? "all" : region.code)}
            className={`relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 text-[12px] transition-[color,transform] ${
              isSelected
                ? "font-semibold text-[var(--fg)]"
                : "font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
            } ${isHoveredFromHero ? "scale-[1.02]" : ""}`}
          >
            {isSelected && (
              <motion.span
                layoutId={reducedMotion ? undefined : "koumei-region-chip"}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-[var(--shadow-pill)]"
              />
            )}
            {!isSelected && isHoveredFromHero && (
              <span
                className="absolute inset-0 rounded-[10px] border border-[var(--border)] bg-[var(--track)]/75"
              />
            )}
            <RegionFlag region={region.code} className="relative z-10" />
            <span className="relative z-10">{region.code}</span>
            <span className="km-num relative z-10 text-[11px] text-[var(--fg-muted)]">
              {region.count}
            </span>
          </button>
        );
      })}
    </div>
  );

  const renderRightControls = () => (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {/* Search Input (32px, rounded 10px) */}
      <div className="relative min-w-[160px] flex-1 sm:w-[210px] sm:flex-none">
        <Search
          size={14}
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("status.search_placeholder")}
          className="h-8 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/80 pl-8 pr-7 text-[12px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)] transition-colors focus:border-[var(--accent)] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t("status.clear_search")}
            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--fg-subtle)] hover:text-[var(--fg)]"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Sort Select + Direction */}
      <div className="inline-flex h-8 items-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/80">
        <select
          value={sortKey}
          onChange={(e) => onSelectSortKey(e.target.value as StatusSortKey)}
          aria-label={t("status.sort")}
          className="h-full cursor-pointer appearance-none bg-transparent pl-2.5 pr-2 text-[12px] font-medium text-[var(--fg)] focus:outline-none"
        >
          {sortOptions.map((opt) => (
            <option
              key={opt.key}
              value={opt.key}
              className="bg-[var(--surface-solid)] text-[var(--fg)]"
            >
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onToggleSortDir}
          disabled={sortKey === "default"}
          className={`flex h-full w-8 items-center justify-center border-l border-[var(--border)] text-[var(--fg-muted)] transition-colors ${
            sortKey === "default"
              ? "cursor-not-allowed opacity-35"
              : "cursor-pointer hover:text-[var(--fg)]"
          }`}
          title={sortDir === "desc" ? text.sortDesc : text.sortAsc}
          aria-label={sortDir === "desc" ? text.sortDesc : text.sortAsc}
        >
          <ArrowDownUp size={13} />
        </button>
      </div>

      {/* Segmented View Switcher */}
      <div className="inline-flex h-8 items-center rounded-[10px] bg-[var(--track)] p-0.5">
        {viewModes.map((mode) => {
          const active = viewMode === mode.key;
          return (
            <button
              key={mode.key}
              type="button"
              onClick={() => setViewMode(mode.key)}
              className={`relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-medium transition-colors ${
                active
                  ? "text-[var(--fg)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId={reducedMotion ? undefined : "koumei-view-pill"}
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-[8px] bg-[var(--surface-solid)] shadow-[var(--shadow-pill)]"
                />
              )}
              <span className="relative z-10">{mode.icon}</span>
              <span className="relative z-10 hidden sm:inline">
                {mode.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="km-glass space-y-2.5 px-3.5 py-3">
      {renderRegionChips()}

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="km-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          {smartButtons.map((btn) => {
            const isActive = smartFilter === btn.key;
            const isZeroCount = btn.count === 0;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() =>
                  onSelectSmartFilter(isActive ? "all" : btn.key)
                }
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-medium transition-colors ${
                  isZeroCount && !isActive
                    ? "opacity-65 hover:opacity-95"
                    : "opacity-100"
                }`}
                style={{
                  backgroundColor: isActive
                    ? btn.activeBg
                    : "transparent",
                  color: isActive
                    ? btn.activeText
                    : "var(--fg-muted)",
                  borderColor: isActive
                    ? btn.activeBorder
                    : "var(--border)",
                }}
              >
                {btn.icon}
                <span>{btn.label}</span>
                <span
                  className={`km-num text-[11px] ${
                    !isActive ? btn.inactiveTintClass : ""
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>

        {renderRightControls()}
      </div>
    </div>
  );
};
