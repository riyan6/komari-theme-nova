import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type KeyValueRowProps = {
  label: ReactNode;
  value: ReactNode;
  /** 0–100 的占比；传入时在值下方显示 2px 细进度线 */
  progress?: number | null;
  /** 系统、内核等长字符串：允许换行并使用更小字号 */
  breakAll?: boolean;
  /** 最后一行不画底部分隔线 */
  last?: boolean;
  className?: string;
};

/** 详情页键值表的一行：最小 48px 行高，右侧值右对齐、tabular-nums。 */
const KeyValueRow = ({
  label,
  value,
  progress,
  breakAll,
  last,
  className,
}: KeyValueRowProps) => {
  const percent =
    typeof progress === "number" && Number.isFinite(progress)
      ? Math.min(100, Math.max(0, progress))
      : null;
  const isDanger = percent !== null && percent > 90;
  const isWarn = percent !== null && !isDanger && percent > 70;

  return (
    <div
      className={cn(
        "km-kv-row flex min-h-[48px] items-center justify-between gap-6 py-2.5",
        !last && "border-b border-[var(--border)]",
        className,
      )}
    >
      <div className="shrink-0 text-[12px] text-[var(--fg-muted)]">{label}</div>
      <div className="flex w-[60%] min-w-0 flex-col items-end justify-center text-right">
        <div
          className={cn(
            "font-num w-full whitespace-nowrap text-right text-[13px] max-sm:whitespace-normal max-sm:break-words",
            isDanger
              ? "text-[var(--danger)]"
              : isWarn
                ? "text-[var(--warn)]"
                : "text-[var(--fg)]",
            breakAll && "whitespace-normal break-all text-[12px]",
          )}
        >
          {value}
        </div>
        {percent !== null && (
          <div className="ui-bar-track mt-1.5">
            <div
              className={cn(
                "ui-bar-fill",
                isDanger && "is-danger",
                isWarn && "is-warn",
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default KeyValueRow;
