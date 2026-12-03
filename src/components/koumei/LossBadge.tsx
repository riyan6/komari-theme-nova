import React from "react";
import { LOSS_ALERT, LOSS_NOTICE } from "@/lib/koumei-tokens";
import { cn } from "@/lib/utils";

export interface LossBadgeProps {
  lossPercent: number | null;
  variant?: "badge" | "text";
  className?: string;
}

export const LossBadge: React.FC<LossBadgeProps> = ({
  lossPercent,
  variant = "badge",
  className,
}) => {
  const hasVal = typeof lossPercent === "number" && Number.isFinite(lossPercent);
  const loss = hasVal ? Math.max(0, lossPercent) : 0;
  const isTextOnly = variant === "text";

  let label = "0%";
  let styleClass = isTextOnly
    ? "bg-transparent px-0 text-[var(--fg-muted)] font-medium"
    : "bg-transparent text-[var(--fg-muted)] font-medium";

  if (!hasVal) {
    label = "—";
    styleClass = isTextOnly
      ? "bg-transparent px-0 text-[var(--fg-subtle)] font-medium"
      : "bg-transparent text-[var(--fg-subtle)] font-medium";
  } else if (loss >= LOSS_ALERT) {
    label =
      loss >= 99.95
        ? "100%"
        : Number.isInteger(loss)
          ? `${loss}%`
          : `${loss.toFixed(1)}%`;
    styleClass = isTextOnly
      ? "bg-transparent px-0 text-[var(--c-danger-600)] font-semibold"
      : "bg-[#EF4444] text-white font-semibold";
  } else if (loss >= LOSS_NOTICE) {
    label = `${loss.toFixed(1)}%`;
    styleClass = isTextOnly
      ? "bg-transparent px-0 text-[var(--c-warn-600)] font-semibold"
      : "bg-[var(--c-warn-50)] text-[var(--c-warn-600)] font-semibold";
  } else if (loss > 0) {
    const clamped = Math.max(0.1, loss);
    label = `${clamped.toFixed(1)}%`;
    styleClass = isTextOnly
      ? "bg-transparent px-0 text-[var(--c-warn-600)] font-medium"
      : "bg-transparent text-[var(--fg-muted)] font-medium";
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
