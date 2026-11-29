import React from "react";
import { cn } from "@/lib/utils";
import { METRIC_CSS_VARS, type MetricColorKey } from "@/lib/koumei-tokens";

export interface ChipProps {
  color?: MetricColorKey | "neutral";
  customColor?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  title?: string;
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

export const Chip: React.FC<ChipProps> = ({
  color = "neutral",
  customColor,
  icon,
  children,
  title,
  className,
  onClick,
}) => {
  const style: React.CSSProperties = customColor
    ? {
        backgroundColor: `${customColor}1a`,
        color: customColor,
      }
    : color === "neutral"
      ? {
          backgroundColor: "var(--track)",
          color: "var(--fg-muted)",
        }
      : {
          backgroundColor: METRIC_CSS_VARS[color].soft,
          color: METRIC_CSS_VARS[color].strong,
        };

  const baseClass = cn(
    "inline-flex h-6 shrink-0 items-center gap-1 rounded-[8px] px-2 text-[12px] font-medium leading-none whitespace-nowrap",
    onClick && "cursor-pointer transition-opacity hover:opacity-85",
    className,
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        style={style}
        className={baseClass}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span>{children}</span>
      </button>
    );
  }

  return (
    <span title={title} style={style} className={baseClass}>
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
