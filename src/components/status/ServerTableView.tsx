import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Chip, StatusDot } from "@/components/koumei";
import { RegionFlag } from "./NodeBadges";
import type { StatusSortDir, StatusSortKey } from "./StatusToolbar";
import { useKoumeiText } from "@/lib/koumei-i18n";
import {
  METRIC_CSS_VARS,
  resolveThresholdColor,
  type MetricColorKey,
} from "@/lib/koumei-tokens";
import type { ProbeNode } from "@/lib/noise-types";
import {
  formatBillingInfo,
  formatCompactBytes,
  formatCompactSpeed,
  formatOfflineDuration,
  formatRegionCode,
} from "@/utils/statusFormat";
import { formatUptime } from "@/utils/unitHelper";

interface ServerTableViewProps {
  nodes: ProbeNode[];
  sortKey: StatusSortKey;
  sortDir: StatusSortDir;
  onToggleSort: (key: StatusSortKey) => void;
}

const MetricBarCell: React.FC<{
  value: number;
  label: string;
  color: MetricColorKey;
  online: boolean;
}> = ({ value, label, color, online }) => {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  const resolved = resolveThresholdColor(clamped, color, !online);
  const vars = METRIC_CSS_VARS[resolved];

  return (
    <div className="flex flex-col items-end gap-1.5">
      <span
        className="km-num text-[13px] leading-none"
        style={{
          color: !online
            ? "var(--fg-subtle)"
            : resolved === "danger" || resolved === "warn"
              ? vars.strong
              : "var(--fg)",
        }}
      >
        {online ? label : "—"}
      </span>
      <div className="h-1.5 w-[88px] overflow-hidden rounded-full bg-[var(--track)]">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: online ? `${clamped}%` : "0%",
            background: `linear-gradient(90deg, ${vars.main}, ${vars.strong})`,
          }}
        />
      </div>
    </div>
  );
};

export const ServerTableView: React.FC<ServerTableViewProps> = ({
  nodes,
  sortKey,
  sortDir,
  onToggleSort,
}) => {
  const { t } = useTranslation();
  const text = useKoumeiText();
  const navigate = useNavigate();

  const renderSortHeader = (
    key: StatusSortKey,
    label: string,
    align: "left" | "right" = "right",
  ) => {
    const active = sortKey === key;
    return (
      <button
        type="button"
        onClick={() => onToggleSort(key)}
        className={`inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium transition-colors ${
          align === "right" ? "justify-end" : "justify-start"
        } ${
          active
            ? "font-semibold text-[var(--accent-text)]"
            : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
        }`}
      >
        <span>{label}</span>
        {active &&
          (sortDir === "desc" ? (
            <ArrowDown size={11} className="text-[var(--accent-text)]" />
          ) : (
            <ArrowUp size={11} className="text-[var(--accent-text)]" />
          ))}
      </button>
    );
  };

  return (
    <div className="km-card overflow-hidden">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[1040px] border-collapse">
          <thead className="sticky top-0 z-10 bg-[var(--surface-glass-strong)] backdrop-blur-md">
            <tr className="h-10 border-b border-[var(--border)]">
              <th className="pl-4 pr-3 text-left font-medium">
                {renderSortHeader("name", t("status.th_node"), "left")}
              </th>
              <th className="px-3 text-left font-medium">
                {renderSortHeader("region", t("status.th_region"), "left")}
              </th>
              <th className="px-3 text-right font-medium">
                {renderSortHeader("load", t("status.th_load"))}
              </th>
              <th className="px-3 text-right font-medium">
                {renderSortHeader("cpu", t("status.th_cpu"))}
              </th>
              <th className="px-3 text-right font-medium">
                {renderSortHeader("mem", t("status.th_ram"))}
              </th>
              <th className="px-3 text-right font-medium">
                {renderSortHeader("disk", t("status.th_disk"))}
              </th>
              <th className="px-3 text-right font-medium">
                {renderSortHeader("traffic", t("status.th_traffic"))}
              </th>
              <th className="px-3 text-right font-medium">
                {renderSortHeader("billing", t("status.th_billing"))}
              </th>
              <th className="px-3 text-right font-medium">
                {renderSortHeader("speed", t("status.th_speed"))}
              </th>
              <th className="pl-3 pr-4 text-right font-medium">
                {renderSortHeader("uptime", t("status.th_uptime"))}
              </th>
            </tr>
          </thead>
          <tbody>
            {nodes.map((node) => {
              const billing = formatBillingInfo(
                {
                  price: node.price,
                  billingCycle: node.billingCycle,
                  currency: node.currency,
                  expiredAt: node.expiredAt,
                  daysLeft: node.daysLeft,
                },
                t,
              );
              const hasTrafficData = node.online || node.total > 0;
              const trafficLimited = node.trafficLimit > 0;
              const trafficPct = trafficLimited
                ? Math.min(100, Math.max(0, node.trafficPercent))
                : 0;
              const trafficColor = resolveThresholdColor(trafficPct, "traffic");

              return (
                <tr
                  key={node.uuid}
                  onClick={() => navigate(`/instance/${node.uuid}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/instance/${node.uuid}`);
                    }
                  }}
                  tabIndex={0}
                  className="h-16 cursor-pointer border-b border-[var(--border)] transition-colors last:border-b-0 hover:bg-[var(--row-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  {/* Node */}
                  <td className="pl-4 pr-3 align-middle">
                    <div className="flex items-center gap-2.5">
                      <StatusDot
                        status={node.online ? "online" : "offline"}
                        size={7}
                      />
                      <RegionFlag region={node.region} />
                      <div className="min-w-0 max-w-[200px]">
                        <div
                          className={`truncate text-[14px] font-semibold leading-tight ${
                            node.online
                              ? "text-[var(--fg)]"
                              : "text-[var(--fg-muted)]"
                          }`}
                        >
                          {node.name}
                        </div>
                        {!node.online && (
                          <div className="mt-0.5 truncate text-[11px] font-medium text-[var(--c-danger-600)]">
                            {formatOfflineDuration(node.lastSeen, t)}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Region */}
                  <td className="px-3 align-middle">
                    <span className="km-num text-[12px] font-medium text-[var(--fg-muted)]">
                      {formatRegionCode(node.region)}
                    </span>
                  </td>

                  {/* Load */}
                  <td className="px-3 text-right align-middle">
                    <span
                      className={`km-num text-[13px] ${
                        node.online
                          ? "text-[var(--c-load-600)]"
                          : "text-[var(--fg-subtle)]"
                      }`}
                    >
                      {node.online ? node.load1.toFixed(2) : "—"}
                    </span>
                  </td>

                  {/* CPU */}
                  <td className="px-3 align-middle">
                    <MetricBarCell
                      value={node.cpu}
                      label={`${node.cpu.toFixed(1)}%`}
                      color="cpu"
                      online={node.online}
                    />
                  </td>

                  {/* Memory */}
                  <td className="px-3 align-middle">
                    <MetricBarCell
                      value={node.mem}
                      label={`${node.mem.toFixed(1)}%`}
                      color="mem"
                      online={node.online}
                    />
                  </td>

                  {/* Disk */}
                  <td className="px-3 align-middle">
                    <MetricBarCell
                      value={node.disk}
                      label={`${node.disk.toFixed(1)}%`}
                      color="disk"
                      online={node.online}
                    />
                  </td>

                  {/* Traffic */}
                  <td className="px-3 align-middle">
                    {!hasTrafficData ? (
                      <div className="km-num text-right text-[13px] text-[var(--fg-subtle)]">
                        —
                      </div>
                    ) : trafficLimited ? (
                      <MetricBarCell
                        value={trafficPct}
                        label={`${formatCompactBytes(node.trafficUsed)} / ${formatCompactBytes(node.trafficLimit)}`}
                        color={trafficColor}
                        online={hasTrafficData}
                      />
                    ) : (
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="km-num whitespace-nowrap text-[13px] text-[var(--fg)]">
                          {formatCompactBytes(node.total)} / ∞
                        </span>
                        <div
                          className="km-bar-unlimited h-1.5 w-[88px] rounded-full"
                          title={text.unlimited}
                        />
                      </div>
                    )}
                  </td>

                  {/* Billing */}
                  <td className="px-3 text-right align-middle">
                    {billing.priceText || billing.remainText ? (
                      <div className="flex flex-col items-end gap-1">
                        {billing.priceText && (
                          <Chip color="price">{billing.priceText}</Chip>
                        )}
                        {billing.remainText && (
                          <span
                            title={billing.expiryTooltip}
                            className="text-[11px] font-medium"
                            style={{
                              color:
                                node.daysLeft !== null && node.daysLeft < 30
                                  ? "var(--c-danger-600)"
                                  : node.daysLeft !== null &&
                                      node.daysLeft <= 90
                                    ? "var(--c-warn-600)"
                                    : "var(--fg-muted)",
                            }}
                          >
                            {billing.remainText}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[12px] text-[var(--fg-subtle)]">
                        —
                      </span>
                    )}
                  </td>

                  {/* Live Speed */}
                  <td className="px-3 text-right align-middle">
                    {node.online ? (
                      <div className="km-num flex flex-col items-end gap-0.5 text-[12px] leading-tight">
                        <span className="text-[var(--c-down-600)]">
                          ↓ {formatCompactSpeed(node.downBytes)}
                        </span>
                        <span className="text-[var(--c-up-600)]">
                          ↑ {formatCompactSpeed(node.upBytes)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[12px] text-[var(--fg-subtle)]">
                        —
                      </span>
                    )}
                  </td>

                  {/* Uptime */}
                  <td className="pl-3 pr-4 text-right align-middle">
                    <span className="km-num whitespace-nowrap text-[12px] text-[var(--fg-muted)]">
                      {node.online ? formatUptime(node.uptime, t) : "—"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
