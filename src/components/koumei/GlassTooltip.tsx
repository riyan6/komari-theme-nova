import React from "react";
import { cn } from "@/lib/utils";

export interface GlassTooltipRow {
  key?: string;
  color: string;
  dashed?: boolean;
  label: string;
  value: string;
}

export interface GlassTooltipCardProps {
  title?: React.ReactNode;
  rows: GlassTooltipRow[];
  className?: string;
}

export const GlassTooltipCard: React.FC<GlassTooltipCardProps> = ({
  title,
  rows,
  className,
}) => {
  if (rows.length === 0) return null;

  return (
    <div
      className={cn(
        "pointer-events-none min-w-[172px] max-w-[280px] rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface-glass-strong)] px-3 py-2 text-[12px] backdrop-blur-md shadow-[var(--shadow-card)]",
        className,
      )}
    >
      {title && (
        <div className="mb-1.5 border-b border-[var(--border)] pb-1 text-[11px] font-medium text-[var(--fg)]">
          {title}
        </div>
      )}
      <div className="flex flex-col gap-1">
        {rows.map((row, idx) => (
          <div
            key={row.key ?? `${row.label}-${idx}`}
            className="flex items-center justify-between gap-4 whitespace-nowrap"
          >
            <span className="inline-flex min-w-0 items-center gap-2 text-[var(--fg-muted)]">
              {row.dashed ? (
                <span
                  aria-hidden="true"
                  className="inline-block h-0.5 w-3 shrink-0 border-t-2 border-dashed"
                  style={{ borderColor: row.color }}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: row.color }}
                />
              )}
              <span className="truncate">{row.label}</span>
            </span>
            <span className="km-num shrink-0 font-semibold text-[var(--fg)]">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export interface RechartsTooltipPayloadItem {
  dataKey?: string | number;
  name?: string | number;
  color?: string;
  stroke?: string;
  value?: number | string | null;
}

export interface RechartsGlassTooltipProps {
  active?: boolean;
  payload?: RechartsTooltipPayloadItem[];
  label?: string | number;
  formatTitle?: (label: unknown) => string;
  formatValue?: (
    value: unknown,
    dataKey: string,
    item: RechartsTooltipPayloadItem,
  ) => string;
  resolveMeta?: (dataKey: string) =>
    | {
        label?: string;
        color?: string;
        dashed?: boolean;
      }
    | undefined;
}

export const RechartsGlassTooltip: React.FC<RechartsGlassTooltipProps> = ({
  active,
  payload,
  label,
  formatTitle,
  formatValue,
  resolveMeta,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  const rows: GlassTooltipRow[] = payload.map((item, idx) => {
    const key = String(item.dataKey ?? idx);
    const meta = resolveMeta?.(key);
    const seriesLabel = meta?.label ?? String(item.name ?? key);
    const color = meta?.color ?? item.stroke ?? item.color ?? "var(--accent)";
    const valueText = formatValue
      ? formatValue(item.value, key, item)
      : item.value === null || item.value === undefined
        ? "—"
        : String(item.value);

    return {
      key,
      color,
      dashed: meta?.dashed,
      label: seriesLabel,
      value: valueText,
    };
  });

  return (
    <GlassTooltipCard
      title={formatTitle ? formatTitle(label) : label !== undefined ? String(label) : undefined}
      rows={rows}
    />
  );
};
