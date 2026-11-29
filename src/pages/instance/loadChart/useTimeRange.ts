import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { buildTimeViews, type TimeRangeMode } from "./timeRange";

/** 性能和延迟各自保存预设时间范围。 */
export function useTimeRange(
  mode: TimeRangeMode,
  onRealtimeActiveChange?: (active: boolean) => void,
) {
  const { t } = useTranslation();
  const timeViews = useMemo(() => buildTimeViews(t, mode), [mode, t]);
  const defaultView = timeViews[0];
  const [viewKey, setViewKey] = useLocalStorage<string>(
    `komari-instance-${mode}-time-range`,
    defaultView.key,
  );
  const selectedView = timeViews.find((view) => view.key === viewKey) ?? defaultView;
  const isRealtime = selectedView.key === "real-time";

  useEffect(() => {
    onRealtimeActiveChange?.(isRealtime);
  }, [isRealtime, onRealtimeActiveChange]);

  useEffect(() => {
    if (viewKey !== selectedView.key) setViewKey(selectedView.key);
  }, [selectedView.key, setViewKey, viewKey]);

  return {
    timeViews,
    selectedView,
    setViewKey,
    isRealtime,
    displayRangeHours: selectedView.hours,
    queryHours: selectedView.hours ?? 1,
  };
}
