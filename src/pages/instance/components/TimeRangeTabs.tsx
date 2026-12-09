import { useId } from "react";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";
import type { useTimeRange } from "../loadChart/useTimeRange";

type TimeRangeTabsProps = {
  range: ReturnType<typeof useTimeRange>;
};

const TimeRangeTabs = ({ range }: TimeRangeTabsProps) => {
  const { timeViews, selectedView, setViewKey } = range;
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const indicatorId = useId();

  return (
    <div
      role="group"
      aria-label={t("common.timeRange")}
      className="flex w-fit max-w-full flex-wrap items-center rounded-[10px] border border-[var(--border)] bg-[var(--track)]/85 p-[3px]"
    >
      {timeViews.map((view) => {
        const selected = view.key === selectedView.key;
        return (
          <button
            key={view.key}
            type="button"
            aria-pressed={selected}
            onClick={() => setViewKey(view.key)}
            className={`relative inline-flex h-[26px] cursor-pointer items-center rounded-[7px] px-2 text-[12px] font-medium whitespace-nowrap transition-colors sm:px-2.5 ${
              selected
                ? "text-[var(--accent-text)] font-semibold"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {selected && (
              <motion.span
                layoutId={reducedMotion ? undefined : `koumei-time-pill-${indicatorId}`}
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-[7px] border border-[var(--accent-soft-border)] bg-[var(--surface-solid)] shadow-[var(--shadow-pill)]"
              />
            )}
            <span className="relative z-10">{view.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default TimeRangeTabs;
