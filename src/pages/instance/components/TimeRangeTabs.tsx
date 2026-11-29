import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";
import { Calendar } from "lucide-react";
import { useKoumeiText } from "@/lib/koumei-i18n";
import type { CustomTimeRange, TimeView } from "../loadChart/types";

type TimeRangeTabsProps = {
  views: TimeView[];
  value: string;
  onChange: (key: string) => void;
  isCustomRange?: boolean;
  customDraftRange?: CustomTimeRange;
  customRangeError?: string | null;
  onUpdateCustomDraft?: (patch: Partial<CustomTimeRange>) => void;
  onSelectRecentRange?: (days: number) => void;
  onApplyCustomRange?: () => void;
};

const TimeRangeTabs = ({
  views,
  value,
  onChange,
  isCustomRange = false,
  customDraftRange,
  customRangeError,
  onUpdateCustomDraft,
  onSelectRecentRange,
  onApplyCustomRange,
}: TimeRangeTabsProps) => {
  const { t } = useTranslation();
  const text = useKoumeiText();
  const reducedMotion = useReducedMotion();
  const [customPanelOpen, setCustomPanelOpen] = useState(false);

  const showCustomPanel = isCustomRange && customPanelOpen && customDraftRange;

  return (
    <div className="relative flex flex-col items-end gap-2">
      <div className="inline-flex flex-wrap items-center rounded-[14px] border border-[var(--border)] bg-[var(--track)]/85 p-1">
        {views.map((view) => {
          const selected = view.key === value;
          const isCustomBtn = view.key === "custom";
          return (
            <button
              key={view.key}
              type="button"
              onClick={() => {
                onChange(view.key);
                if (isCustomBtn) {
                  setCustomPanelOpen((prev) => (selected ? !prev : true));
                } else {
                  setCustomPanelOpen(false);
                }
              }}
              className={`relative inline-flex h-7 cursor-pointer items-center gap-1 rounded-[10px] px-2.5 text-[12px] font-medium transition-colors ${
                selected
                  ? "text-[var(--accent-text)] font-semibold"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {selected && (
                <motion.span
                  layoutId={reducedMotion ? undefined : "koumei-time-pill"}
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-[10px] border border-[var(--accent-soft-border)] bg-[var(--surface-solid)] shadow-[var(--shadow-pill)]"
                />
              )}
              {isCustomBtn && <Calendar size={12} className="relative z-10" />}
              <span className="relative z-10">{view.label}</span>
            </button>
          );
        })}
      </div>

      {showCustomPanel && (
        <div className="km-glass z-30 w-full max-w-[440px] bg-[var(--surface-glass-strong)] p-3.5 shadow-xl">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[var(--fg)]">
              {t("chart.customRange")}
            </span>
            <div className="flex items-center gap-1.5">
              {[1, 7, 15].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => onSelectRecentRange?.(days)}
                  className="h-6 cursor-pointer rounded-[8px] border border-[var(--border)] bg-[var(--surface-solid)] px-2 text-[11px] font-medium text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                >
                  {t("chart.days", { count: days })}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="space-y-1 text-[11px] text-[var(--fg-muted)]">
              <span>{t("chart.startTime")}</span>
              <input
                type="datetime-local"
                value={customDraftRange.start}
                onChange={(e) =>
                  onUpdateCustomDraft?.({ start: e.target.value })
                }
                className="h-8 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)] px-2 text-[12px] text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-[11px] text-[var(--fg-muted)]">
              <span>{t("chart.endTime")}</span>
              <input
                type="datetime-local"
                value={customDraftRange.end}
                onChange={(e) =>
                  onUpdateCustomDraft?.({ end: e.target.value })
                }
                className="h-8 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)] px-2 text-[12px] text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </div>

          {customRangeError && (
            <p className="mt-2 text-[11px] text-[var(--c-danger-600)]">
              {customRangeError}
            </p>
          )}

          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCustomPanelOpen(false)}
              className="h-7 cursor-pointer rounded-[10px] border border-[var(--border)] px-3 text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              {text.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyCustomRange?.();
                setCustomPanelOpen(false);
              }}
              className="h-7 cursor-pointer rounded-[10px] bg-[var(--accent)] px-3 text-[12px] font-semibold text-[var(--accent-fg)]"
            >
              {text.apply}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimeRangeTabs;
