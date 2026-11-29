import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Link2,
  Search,
} from "lucide-react";
import { StatusDot } from "@/components/koumei";
import { RegionFlag } from "@/components/status/NodeBadges";
import type { ProbeNode } from "@/lib/noise-types";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { formatRegionCode } from "@/utils/statusFormat";

export interface InstanceTopBarProps {
  nodes: ProbeNode[];
  currentUuid: string;
}

export const InstanceTopBar: React.FC<InstanceTopBarProps> = ({
  nodes,
  currentUuid,
}) => {
  const navigate = useNavigate();
  const text = useKoumeiText();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  const currentIndex = useMemo(
    () => nodes.findIndex((n) => n.uuid === currentUuid),
    [nodes, currentUuid],
  );
  const currentNode = currentIndex >= 0 ? nodes[currentIndex] : undefined;
  const prevNode =
    nodes.length > 1 && currentIndex >= 0
      ? nodes[(currentIndex - 1 + nodes.length) % nodes.length]
      : undefined;
  const nextNode =
    nodes.length > 1 && currentIndex >= 0
      ? nodes[(currentIndex + 1) % nodes.length]
      : undefined;

  const filteredNodes = useMemo(() => {
    const q = switcherQuery.trim().toLowerCase();
    if (!q) return nodes;
    return nodes.filter((n) =>
      `${n.name} ${n.region} ${n.group} ${n.ip}`.toLowerCase().includes(q),
    );
  }, [nodes, switcherQuery]);

  // ArrowLeft / ArrowRight keyboard navigation when not typing in an input
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowLeft" && prevNode) {
        event.preventDefault();
        navigate(`/instance/${prevNode.uuid}`);
      } else if (event.key === "ArrowRight" && nextNode) {
        event.preventDefault();
        navigate(`/instance/${nextNode.uuid}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, nextNode, prevNode]);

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

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyLink = () => {
    if (typeof window === "undefined") return;
    void navigator.clipboard?.writeText(window.location.href);
    setCopiedLink(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedLink(false);
      copyTimerRef.current = null;
    }, 1500);
  };

  return (
    <div className="relative z-30 flex flex-wrap items-center justify-between gap-3">
      {/* Left: Back (36px circle) + Node Switcher + Copy Link */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          to="/"
          title="Back"
          aria-label="Back to overview"
          className="km-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          <ArrowLeft size={16} />
        </Link>

        {/* Node Switcher Group */}
        <div ref={dropdownRef} className="relative inline-flex">
          <div className="inline-flex h-9 items-center rounded-[12px] border border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-md shadow-[var(--shadow-pill)]">
            <button
              type="button"
              disabled={!prevNode}
              onClick={() => prevNode && navigate(`/instance/${prevNode.uuid}`)}
              title={text.prevNode}
              aria-label={text.prevNode}
              className="flex h-full w-8 cursor-pointer items-center justify-center rounded-l-[12px] text-[var(--fg-muted)] transition-colors hover:bg-[var(--row-hover)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft size={15} />
            </button>

            <button
              type="button"
              onClick={() => setSwitcherOpen((prev) => !prev)}
              className="flex h-full max-w-[180px] sm:max-w-[240px] cursor-pointer items-center gap-2 border-x border-[var(--border)] px-3 text-[13px] font-medium text-[var(--fg)] hover:bg-[var(--row-hover)]"
              aria-expanded={switcherOpen}
              title={text.switchNode}
            >
              {currentNode && <RegionFlag region={currentNode.region} />}
              <span className="truncate">
                {currentNode?.name ?? text.switchNode}
              </span>
              <ChevronDown
                size={13}
                className={`shrink-0 text-[var(--fg-muted)] transition-transform ${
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
              className="flex h-full w-8 cursor-pointer items-center justify-center rounded-r-[12px] text-[var(--fg-muted)] transition-colors hover:bg-[var(--row-hover)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          {switcherOpen && (
            <div className="km-glass absolute left-0 top-full z-50 mt-2 w-[280px] overflow-hidden !bg-[var(--surface-glass-strong)] shadow-xl">
              <div className="flex items-center gap-2 border-b border-[var(--border)] px-3 py-2">
                <Search size={13} className="shrink-0 text-[var(--fg-subtle)]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={switcherQuery}
                  onChange={(e) => setSwitcherQuery(e.target.value)}
                  placeholder={text.switchNodePlaceholder}
                  className="w-full bg-transparent text-[12px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:outline-none"
                />
              </div>
              <div className="max-h-[280px] overflow-y-auto p-1.5">
                {filteredNodes.length === 0 ? (
                  <div className="py-6 text-center text-[12px] text-[var(--fg-muted)]">
                    {text.searchModalEmpty}
                  </div>
                ) : (
                  filteredNodes.map((item) => {
                    const isCurrent = item.uuid === currentUuid;
                    return (
                      <button
                        key={item.uuid}
                        type="button"
                        onClick={() => {
                          setSwitcherOpen(false);
                          navigate(`/instance/${item.uuid}`);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left text-[12px] transition-colors ${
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
                        <span className="km-num shrink-0 text-[11px] text-[var(--fg-subtle)]">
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

        {/* Copy Link Button */}
        <button
          type="button"
          onClick={handleCopyLink}
          className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[12px] border px-3 text-[12px] font-medium transition-colors ${
            copiedLink
              ? "border-[rgba(34,197,94,0.35)] bg-[var(--c-ok-50)] text-[var(--c-ok-600)]"
              : "border-[var(--border)] bg-[var(--surface-glass)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
          }`}
        >
          {copiedLink ? <Check size={14} /> : <Link2 size={14} />}
          <span className="hidden sm:inline">
            {copiedLink ? text.linkCopied : text.copyLink}
          </span>
        </button>
      </div>
    </div>
  );
};
