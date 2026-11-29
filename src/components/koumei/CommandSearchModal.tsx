import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Search, X } from "lucide-react";
import { useNoiseProbe } from "@/hooks/useNoiseProbe";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { getRegionColor } from "@/lib/koumei-tokens";
import { RegionFlag } from "@/components/status/NodeBadges";
import { formatCompactSpeed, formatRegionCode } from "@/utils/statusFormat";
import { StatusDot } from "./StatusDot";

export interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  open,
  onClose,
}) => {
  const navigate = useNavigate();
  const { nodes } = useNoiseProbe();
  const text = useKoumeiText();
  const reducedMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = !q
      ? nodes
      : nodes.filter((node) => {
          const hay =
            `${node.name} ${node.region} ${node.group} ${node.ip} ${node.os} ${node.provider} ${node.tags}`.toLowerCase();
          return hay.includes(q);
        });
    return list.slice(0, 12);
  }, [nodes, query]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 16);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (activeIndex >= matches.length) {
      setActiveIndex(Math.max(0, matches.length - 1));
    }
  }, [activeIndex, matches.length]);

  const handleSelect = (uuid: string) => {
    onClose();
    navigate(`/instance/${uuid}`);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (matches.length > 0) {
        setActiveIndex((prev) => (prev + 1) % matches.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (matches.length > 0) {
        setActiveIndex((prev) => (prev - 1 + matches.length) % matches.length);
      }
    } else if (event.key === "Enter" && matches[activeIndex]) {
      event.preventDefault();
      handleSelect(matches[activeIndex].uuid);
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[12vh]"
          onKeyDown={handleKeyDown}
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.14 }}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={text.searchModalPlaceholder}
            initial={reducedMotion ? false : { opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.16, ease: "easeOut" }}
            className="km-glass relative z-10 w-full max-w-[560px] overflow-hidden bg-[var(--surface-glass-strong)] shadow-2xl"
          >
            {/* Input row */}
            <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
              <Search size={16} className="shrink-0 text-[var(--fg-muted)]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder={text.searchModalPlaceholder}
                className="h-7 w-full bg-transparent text-[14px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[var(--fg-muted)] hover:bg-[var(--track)] hover:text-[var(--fg)]"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="hidden cursor-pointer rounded-[8px] border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] sm:inline-block"
              >
                ESC
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[360px] overflow-y-auto p-2">
              {matches.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[var(--fg-muted)]">
                  {text.searchModalEmpty}
                </div>
              ) : (
                matches.map((node, index) => {
                  const isActive = index === activeIndex;
                  const regionColor = getRegionColor(node.region);
                  return (
                    <button
                      key={node.uuid}
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => handleSelect(node.uuid)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? "bg-[var(--c-cpu-50)]"
                          : "hover:bg-[var(--row-hover)]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]"
                          style={{ backgroundColor: `${regionColor}1a` }}
                        >
                          <RegionFlag region={node.region} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <StatusDot
                              status={node.online ? "online" : "offline"}
                              size={7}
                            />
                            <span className="truncate text-[14px] font-semibold text-[var(--fg)]">
                              {node.name}
                            </span>
                            {node.group && (
                              <span className="hidden rounded-[6px] bg-[var(--track)] px-1.5 py-0.5 text-[11px] text-[var(--fg-muted)] sm:inline-block">
                                {node.group}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[var(--fg-muted)]">
                            <span>{formatRegionCode(node.region)}</span>
                            <span>·</span>
                            <span>{node.cores}C</span>
                            {node.ip && (
                              <>
                                <span>·</span>
                                <span className="km-mono truncate">
                                  {node.ip}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        {node.online && (
                          <div className="hidden text-right text-[12px] sm:block">
                            <div className="km-num text-[var(--c-cpu-600)]">
                              CPU {Math.round(node.cpu)}%
                            </div>
                            <div className="km-num text-[var(--fg-muted)]">
                              ↓ {formatCompactSpeed(node.downBytes)}
                            </div>
                          </div>
                        )}
                        <ArrowRight
                          size={14}
                          className={`shrink-0 transition-opacity ${
                            isActive
                              ? "text-[var(--accent-text)] opacity-100"
                              : "text-[var(--fg-subtle)] opacity-40"
                          }`}
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-2 text-[11px] text-[var(--fg-subtle)]">
              <span>{text.searchModalHint}</span>
              <span className="km-num">{matches.length}</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
