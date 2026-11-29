import React from "react";
import { LOSS_ALERT, LOSS_NOTICE } from "@/lib/koumei-tokens";
import { cn } from "@/lib/utils";

export interface LossBadgeProps {
  lossPercent: number | null;
  className?: string;
}

export const LossBadge: React.FC<LossBadgeProps> = ({
  lossPercent,
  className,
}) => {
  const hasVal = typeof lossPercent === "number" && Number.isFinite(lossPercent);
  const loss = hasVal ? Math.max(0, lossPercent) : 0;

  let label = "0%";
  let styleClass =
    "bg-transparent text-[var(--fg-muted)] font-medium";

  if (!hasVal) {
    label = "—";
    styleClass =
      "bg-transparent text-[var(--fg-subtle)] font-medium";
  } else if (loss >= LOSS_ALERT) {
    label =
      loss >= 99.95
        ? "100%"
        : Number.isInteger(loss)
          ? `${loss}%`
          : `${loss.toFixed(1)}%`;
    styleClass = "bg-[#EF4444] text-white font-semibold";
  } else if (loss >= LOSS_NOTICE) {
    label = `${loss.toFixed(1)}%`;
    styleClass =
      "bg-[var(--c-warn-50)] text-[var(--c-warn-600)] font-semibold";
  } else if (loss > 0) {
    const clamped = Math.max(0.1, loss);
    label = `${clamped.toFixed(1)}%`;
    styleClass =
      "bg-transparent text-[var(--fg-muted)] font-medium";
  }

  return (
    <span
      className={cn(
        "km-num inline-flex h-[18px] shrink-0 items-center justify-center whitespace-nowrap rounded-[6px] px-1.5 text-[11px] leading-none",
        styleClass,
        className,
      )}
    >
      {label}
    </span>
  );
};
