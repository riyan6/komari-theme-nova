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
    "bg-[rgba(34,197,94,0.10)] text-[#16A34A] dark:bg-[rgba(34,197,94,0.15)] dark:text-[#4ADE80] font-medium";

  if (!hasVal) {
    label = "—";
    styleClass =
      "bg-[rgba(100,116,139,0.10)] text-[#64748B] dark:text-[#94A3B8] font-medium";
  } else if (loss >= LOSS_ALERT) {
    label =
      loss >= 99.95
        ? "100%"
        : Number.isInteger(loss)
          ? `${loss}%`
          : `${loss.toFixed(1)}%`;
    styleClass = "bg-[#EF4444] text-white font-bold";
  } else if (loss >= LOSS_NOTICE) {
    label = `${loss.toFixed(1)}%`;
    styleClass =
      "bg-[rgba(249,115,22,0.14)] text-[#C2410C] dark:bg-[rgba(249,115,22,0.18)] dark:text-[#FB923C] font-semibold";
  } else if (loss > 0) {
    const clamped = Math.max(0.1, loss);
    label = `${clamped.toFixed(1)}%`;
    styleClass =
      "bg-[rgba(100,116,139,0.10)] text-[#64748B] dark:bg-[rgba(148,163,184,0.14)] dark:text-[#94A3B8] font-medium";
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
