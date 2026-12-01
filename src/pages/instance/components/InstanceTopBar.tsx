import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { Chip, StatusDot } from "@/components/koumei";
import { RegionFlag } from "@/components/status/NodeBadges";
import type { ProbeNode } from "@/lib/noise-types";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { parseNodeTags } from "@/lib/koumei-tokens";
import { formatOfflineDuration, formatRegionCode } from "@/utils/statusFormat";

export interface InstanceTopBarProps {
  nodes: ProbeNode[];
  currentUuid: string;
}

export const InstanceTopBar: React.FC<InstanceTopBarProps> = ({
  nodes,
  currentUuid,
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const text = useKoumeiText();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const currentIndex = useMemo(
    () => nodes.findIndex((n) => n.uuid === currentUuid),
    [nodes, currentUuid],
  );
  const currentNode = nodes[currentIndex];
  const prevNode =
    nodes.length > 1 && currentIndex >= 0
      ? nodes[(currentIndex - 1 + nodes.length) % nodes.length]
      : undefined;
  const nextNode =
    nodes.length > 1 && currentIndex >= 0
      ? nodes[(currentIndex + 1) % nodes.length]
      : undefined;
  const seenTags = new Set<string>();
  const remarkTags = parseNodeTags(currentNode?.tags).filter((tag) => {
    const key = tag.toLowerCase();
    if (seenTags.has(key)) return false;
    seenTags.add(key);
    return true;
  });

  const filteredNodes = useMemo(() => {
    const q = switcherQuery.trim().toLowerCase();
    if (!q) return nodes;
    return nodes.filter((n) =>
      `${n.name} ${n.region} ${n.group} ${n.ip}`.toLowerCase().includes(q),
    );
  }, [nodes, switcherQuery]);

  const handleSwitcherKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      switcherOpen || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey
    ) {
      return;
    }

    const target =
      event.key === "ArrowLeft" ? prevNode :
      event.key === "ArrowRight" ? nextNode : undefined;
    if (target) {
      event.preventDefault();
      navigate(`/instance/${target.uuid}`);
    }
  };

  useEffect(() => {
    if (!switcherOpen) {
      setSwitcherQuery("");
      return;
    }
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 16);
    const onOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onOutside);
    };
  }, [switcherOpen]);

  return (
    <header
      data-km-instance-topbar=""
      className="relative z-30 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2"
    >
      <div className="flex min-w-0 grow basis-48 items-center gap-2 sm:gap-3">
        <Link
          to="/"
          title={t("common.returnToOverview")}
          aria-label={t("common.returnToOverview")}
          className="km-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          <ArrowLeft size={16} />
        </Link>

        {currentNode && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
            <div className="flex min-w-0 max-w-full items-center gap-2">
              <RegionFlag region={currentNode.region} className="!h-[18px] !w-6 !rounded-[4px]" />
              <h1 className="min-w-0 text-[16px] font-semibold leading-tight text-[var(--fg)] [overflow-wrap:anywhere] sm:text-[18px]">
                {currentNode.name}
              </h1>
            </div>
            <span className={`inline-flex max-w-full items-center gap-1.5 text-[13px] font-medium ${
              currentNode.online ? "text-[var(--c-ok-600)]" : "text-[var(--c-danger-600)]"
            }`}>
              <StatusDot status={currentNode.online ? "online" : "offline"} size={7} />
              {currentNode.online
                ? t("status.online")
                : formatOfflineDuration(currentNode.lastSeen, t)}
            </span>
            {remarkTags.map((tag) => (
              <Chip
                key={tag}
                color="mem"
                className="h-auto min-h-6 max-w-full shrink py-1 text-[13px] leading-tight whitespace-normal [overflow-wrap:anywhere] [&>span]:min-w-0"
              >
                {tag}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div ref={dropdownRef} className="relative ml-auto min-w-0 max-w-full shrink-0">
        <div
          onKeyDown={handleSwitcherKeyDown}
          className="inline-flex min-h-10 max-w-full items-stretch rounded-[12px] border border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-md shadow-[var(--shadow-pill)]"
        >
          <button
            type="button"
            disabled={!prevNode}
            onClick={() => prevNode && navigate(`/instance/${prevNode.uuid}`)}
            title={text.prevNode}
            aria-label={text.prevNode}
            className="flex w-9 shrink-0 cursor-pointer items-center justify-center rounded-l-[12px] text-[var(--fg-muted)] transition-colors hover:bg-[var(--row-hover)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft size={15} />
          </button>

          <button
            type="button"
            onClick={() => setSwitcherOpen((prev) => !prev)}
            className="flex min-w-0 cursor-pointer items-center gap-2 border-x border-[var(--border)] px-3 py-1.5 text-[13px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--row-hover)]"
            aria-expanded={switcherOpen}
          >
            <span>{text.switchNode}</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`shrink-0 text-[var(--fg-muted)] motion-safe:transition-transform ${
                switcherOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <button
            type="button"
            disabled={!nextNode}
            onClick={() => nextNode && navigate(`/instance/${nextNode.uuid}`)}
            title={text.nextNode}
            aria-label={text.nextNode}
            className="flex w-9 shrink-0 cursor-pointer items-center justify-center rounded-r-[12px] text-[var(--fg-muted)] transition-colors hover:bg-[var(--row-hover)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        {switcherOpen && (
          <div className="km-glass absolute right-0 top-full z-50 mt-2 w-[280px] max-w-[calc(100vw_-_2rem)] overflow-hidden !bg-[var(--surface-glass-strong)] shadow-xl">
            <div className="flex items-center gap-2 border-b border-[var(--border)] px-3 py-2">
              <Search size={13} className="shrink-0 text-[var(--fg-subtle)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={switcherQuery}
                onChange={(e) => setSwitcherQuery(e.target.value)}
                placeholder={text.switchNodePlaceholder}
                className="w-full bg-transparent text-[13px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:outline-none"
              />
            </div>
            <div className="max-h-[280px] overflow-y-auto p-1.5">
              {filteredNodes.length === 0 ? (
                <div className="py-6 text-center text-[13px] text-[var(--fg-muted)]">
                  {text.searchModalEmpty}
                </div>
              ) : (
                filteredNodes.map((item) => {
                  const isCurrent = item.uuid === currentUuid;
                  return (
                    <button
                      key={item.uuid}
                      type="button"
                      aria-current={isCurrent ? "page" : undefined}
                      onClick={() => {
                        setSwitcherOpen(false);
                        navigate(`/instance/${item.uuid}`);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left text-[13px] transition-colors ${
                        isCurrent
                          ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-text)]"
                          : "text-[var(--fg)] hover:bg-[var(--row-hover)]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <StatusDot
                          status={item.online ? "online" : "offline"}
                          size={6}
                        />
                        <RegionFlag region={item.region} />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="km-num shrink-0 text-[var(--fg-subtle)]">
                        {formatRegionCode(item.region)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

    </header>
  );
};
