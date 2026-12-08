import { useId } from "react";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";

export type InstanceTabKey = "overview" | "network";

export const resolveInstanceTab = (value: string | null): InstanceTabKey =>
  value === "network" ? "network" : "overview";

export interface InstanceTabsProps {
  active: InstanceTabKey;
  onChange: (tab: InstanceTabKey) => void;
  className?: string;
}

export const InstanceTabs = ({
  active,
  onChange,
  className,
}: InstanceTabsProps) => {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const indicatorId = useId();

  const tabs: Array<{ key: InstanceTabKey; label: string }> = [
    { key: "overview", label: t("instanceDetails.overview") },
    { key: "network", label: t("instanceDetails.networkQuality") },
  ];

  return (
    <div
      role="tablist"
      aria-label={t("instanceDetails.tabsLabel")}
      className={`inline-flex items-center rounded-[12px] border border-[var(--border)] bg-[var(--track)]/85 p-0.5 ${className ?? ""}`}
    >
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.key)}
            className={`relative inline-flex h-8 cursor-pointer items-center rounded-[9px] px-3.5 text-[13px] whitespace-nowrap transition-colors ${
              selected
                ? "font-semibold text-[var(--accent-text)]"
                : "font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {selected && (
              <motion.span
                layoutId={
                  reducedMotion ? undefined : `koumei-instance-tab-${indicatorId}`
                }
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-[9px] border border-[var(--accent-soft-border)] bg-[var(--surface-solid)] shadow-[var(--shadow-pill)]"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};
