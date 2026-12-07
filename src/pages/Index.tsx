import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StatusHero } from "@/components/status/StatusHero";
import {
  StatusToolbar,
  type SmartFilterKey,
  type StatusSortDir,
  type StatusSortKey,
  type StatusViewMode,
} from "@/components/status/StatusToolbar";
import { ServerCardGrid } from "@/components/status/ServerCardGrid";
import { ServerTableView } from "@/components/status/ServerTableView";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import { useNoiseProbe } from "@/hooks/useNoiseProbe";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useCnyRates } from "@/hooks/useExchangeRates";
import { VIEW_MODE_STORAGE_KEY } from "@/lib/theme-config";
import {
  UNGROUPED_KEY,
  isNodeExpiringSoon,
  isNodeHighLoad,
  useFleetMetrics,
  useFleetPingPreview,
} from "@/hooks/useFleetMetrics";

const readStoredViewMode = (): StatusViewMode | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (!raw) return null;
    const cleaned = raw.replace(/^"|"$/g, "").trim().toLowerCase();
    if (cleaned === "card" || cleaned === "table") {
      return cleaned;
    }
  } catch {
    // ignore storage errors
  }
  return null;
};

const resolveDefaultViewMode = (value: unknown): StatusViewMode => {
  if (typeof value !== "string") return "card";
  const normalized = value.trim().toLowerCase();
  if (normalized === "table") return "table";
  return "card";
};

const Index: React.FC = () => {
  const { t } = useTranslation();
  const { themeSettings, localThemeSettings } = usePublicInfo();
  const { nodes, isLoading } = useNoiseProbe();
  const cnyRates = useCnyRates();

  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<StatusSortKey>("default");
  const [sortDir, setSortDir] = useState<StatusSortDir>("desc");
  const [selectedGroup, setSelectedGroup] = useLocalStorage<string>(
    "koumeiSelectedGroup",
    "all",
  );
  const [selectedRegion, setSelectedRegion] = useState<string>("all");
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  const [smartFilter, setSmartFilter] = useState<SmartFilterKey>("all");
  const [userViewMode, setUserViewMode] = useState<StatusViewMode | null>(
    readStoredViewMode,
  );
  const prevLocalDefaultViewRef = useRef(localThemeSettings.defaultView);

  useEffect(() => {
    if (prevLocalDefaultViewRef.current !== localThemeSettings.defaultView) {
      prevLocalDefaultViewRef.current = localThemeSettings.defaultView;
      setUserViewMode(null);
    }
  }, [localThemeSettings.defaultView]);

  const fleet = useFleetMetrics(nodes, cnyRates);
  const pingPreviewMap = useFleetPingPreview(nodes);

  const viewMode: StatusViewMode =
    userViewMode ?? resolveDefaultViewMode(themeSettings.defaultView);

  const handleViewModeChange = useCallback((mode: StatusViewMode) => {
    setUserViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSelectGroup = useCallback(
    (group: string) => {
      setSelectedGroup(group);
      if (group === "all") {
        setSelectedRegion("all");
      }
    },
    [setSelectedGroup],
  );

  const smartCounts = useMemo(
    () => ({
      offline: fleet.offlineCount,
      packetLoss: nodes.filter(
        (n) => n.online && Boolean(pingPreviewMap.get(n.uuid)?.hasLoss),
      ).length,
      highLoad: fleet.highLoadCount,
      expiring: fleet.expiringCount,
    }),
    [
      fleet.expiringCount,
      fleet.highLoadCount,
      fleet.offlineCount,
      nodes,
      pingPreviewMap,
    ],
  );

  const processedNodes = useMemo(() => {
    const q = query.trim().toLowerCase();

    let result = nodes.filter((node) => {
      const groupKey = node.group.trim() || UNGROUPED_KEY;
      if (selectedGroup !== "all" && groupKey !== selectedGroup) {
        return false;
      }

      const code = node.region.trim().toUpperCase() || "UN";
      if (selectedRegion !== "all" && code !== selectedRegion) {
        return false;
      }

      if (smartFilter === "offline" && node.online) {
        return false;
      }
      if (
        smartFilter === "packetLoss" &&
        !(node.online && Boolean(pingPreviewMap.get(node.uuid)?.hasLoss))
      ) {
        return false;
      }
      if (smartFilter === "highLoad" && !isNodeHighLoad(node)) {
        return false;
      }
      if (smartFilter === "expiring" && !isNodeExpiringSoon(node)) {
        return false;
      }

      if (!q) return true;
      const searchStr =
        `${node.name} ${node.region} ${node.os} ${node.provider} ${node.ip} ${node.group} ${node.tags}`.toLowerCase();
      return searchStr.includes(q);
    });

    if (sortKey === "default") {
      // Default: Offline nodes sort FIRST so anomalies surface immediately
      result = [...result].sort((a, b) => {
        if (a.online !== b.online) return a.online ? 1 : -1;
        return 0;
      });
    } else {
      const mul = sortDir === "asc" ? 1 : -1;
      result = [...result].sort((a, b) => {
        if (sortKey === "topTraffic") {
          return mul * (a.total - b.total);
        }
        if (sortKey === "peak") {
          if (a.online !== b.online) return a.online ? -1 : 1;
          const aPeak = Math.max(a.cpu, a.mem, a.disk);
          const bPeak = Math.max(b.cpu, b.mem, b.disk);
          return mul * (aPeak - bPeak);
        }
        if (sortKey === "name") {
          return mul * a.name.localeCompare(b.name);
        }
        if (sortKey === "region") {
          const aReg = a.region.trim().toUpperCase();
          const bReg = b.region.trim().toUpperCase();
          if (Boolean(aReg) !== Boolean(bReg)) return aReg ? -1 : 1;
          return mul * aReg.localeCompare(bReg);
        }
        if (sortKey === "traffic") {
          const aHasData = a.online || a.total > 0;
          const bHasData = b.online || b.total > 0;
          if (aHasData !== bHasData) return aHasData ? -1 : 1;
          const aHasQuota = a.trafficLimit > 0;
          const bHasQuota = b.trafficLimit > 0;
          if (aHasQuota && bHasQuota) {
            return mul * (a.trafficPercent - b.trafficPercent);
          }
          if (aHasQuota !== bHasQuota) return aHasQuota ? -1 : 1;
          return mul * (a.total - b.total);
        }
        if (sortKey === "billing") {
          const aHasBilling = a.daysLeft !== null || a.price !== 0;
          const bHasBilling = b.daysLeft !== null || b.price !== 0;
          if (aHasBilling !== bHasBilling) return aHasBilling ? -1 : 1;
          if (
            a.daysLeft !== null &&
            b.daysLeft !== null &&
            a.daysLeft !== b.daysLeft
          ) {
            return mul * (a.daysLeft - b.daysLeft);
          }
          if ((a.daysLeft !== null) !== (b.daysLeft !== null)) {
            return a.daysLeft !== null ? -1 : 1;
          }
          return mul * (a.price - b.price);
        }

        if (a.online !== b.online) {
          return a.online ? -1 : 1;
        }
        if (sortKey === "load") return mul * (a.load1 - b.load1);
        if (sortKey === "cpu") return mul * (a.cpu - b.cpu);
        if (sortKey === "mem") return mul * (a.mem - b.mem);
        if (sortKey === "disk") return mul * (a.disk - b.disk);
        if (sortKey === "speed") {
          return mul * (a.downBytes + a.upBytes - (b.downBytes + b.upBytes));
        }
        if (sortKey === "uptime") return mul * (a.uptime - b.uptime);
        return 0;
      });
    }

    return result;
  }, [
    nodes,
    pingPreviewMap,
    query,
    selectedGroup,
    selectedRegion,
    smartFilter,
    sortDir,
    sortKey,
  ]);

  const handleToggleSort = (key: StatusSortKey) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("desc");
    } else if (sortDir === "desc") {
      setSortDir("asc");
    } else {
      setSortKey("default");
      setSortDir("desc");
    }
  };

  const handleSelectSortKey = (key: StatusSortKey) => {
    setSortKey(key);
    if (key === "default") {
      setSortDir("desc");
    }
  };

  const handleToggleSortDir = () => {
    setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
  };

  const hasActiveFilter =
    Boolean(query) ||
    selectedGroup !== "all" ||
    selectedRegion !== "all" ||
    smartFilter !== "all";

  return (
    <div className="w-full space-y-3.5">
      <StatusHero
        fleet={fleet}
        selectedRegion={selectedRegion}
        hoveredRegion={hoveredRegion}
        onSelectRegion={setSelectedRegion}
        onHoverRegion={setHoveredRegion}
        toolbar={
          <StatusToolbar
            groupStats={fleet.groupStats}
            selectedGroup={selectedGroup}
            onSelectGroup={handleSelectGroup}
            smartFilter={smartFilter}
            onSelectSmartFilter={setSmartFilter}
            smartCounts={smartCounts}
            query={query}
            setQuery={setQuery}
            sortKey={sortKey}
            sortDir={sortDir}
            onSelectSortKey={handleSelectSortKey}
            onToggleSortDir={handleToggleSortDir}
            viewMode={viewMode}
            setViewMode={handleViewModeChange}
            className="flex-1"
          />
        }
      />

      <section>
        {processedNodes.length === 0 ? (
          <div className="km-glass flex flex-col items-start justify-center p-8">
            <div className="text-[14px] font-medium text-[var(--fg)]">
              {nodes.length
                ? t("status.no_match")
                : isLoading
                  ? t("status.waiting_telemetry")
                  : t("status.no_nodes")}
            </div>
            {hasActiveFilter && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="h-8 cursor-pointer rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 text-[12px] font-medium text-[var(--fg)] hover:border-[var(--accent)]"
                  >
                    {t("status.clear_search")}
                  </button>
                )}
                {(selectedGroup !== "all" || selectedRegion !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGroup("all");
                      setSelectedRegion("all");
                    }}
                    className="h-8 cursor-pointer rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 text-[12px] font-medium text-[var(--fg)] hover:border-[var(--accent)]"
                  >
                    {t("common.all")}
                  </button>
                )}
                {smartFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setSmartFilter("all")}
                    className="h-8 cursor-pointer rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 text-[12px] font-medium text-[var(--fg)] hover:border-[var(--accent)]"
                  >
                    {t("status.sort_default")}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : viewMode === "card" ? (
          <ServerCardGrid
            nodes={processedNodes}
            pingPreviewMap={pingPreviewMap}
          />
        ) : (
          <ServerTableView
            nodes={processedNodes}
            sortKey={sortKey}
            sortDir={sortDir}
            onToggleSort={handleToggleSort}
          />
        )}
      </section>
    </div>
  );
};

export default Index;
