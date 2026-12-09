import React, { useContext, useEffect, useId, useMemo, useState } from "react";
import { Link, useMatch } from "react-router-dom";
import { ArrowUpRight, Command, Menu, Moon, Search, Settings, Sun, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import { useNodeList } from "@/contexts/NodeListContext";
import { useLiveData } from "@/contexts/LiveDataContext";
import { ThemeContext } from "@/contexts/ThemeContext";
import { useSystemTheme } from "@/hooks/useSystemTheme";
import { writeLanguageCookie } from "@/utils/language";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { CommandSearchModal } from "@/components/koumei/CommandSearchModal";
import { ThemeSettingsDrawer } from "@/components/koumei/ThemeSettingsDrawer";
import {
  InstanceTabs,
  type InstanceTabKey,
} from "@/components/InstanceTabs";
import { useInstanceTab } from "@/contexts/InstanceTabContext";
import { RegionFlag } from "@/components/status/NodeBadges";
import { StatusDot } from "@/components/koumei/StatusDot";

const DockedInstanceStatusDot: React.FC<{ uuid: string }> = ({ uuid }) => {
  const { live_data } = useLiveData();
  const isOnline = Boolean(live_data?.data?.online?.includes(uuid));
  return <StatusDot status={isOnline ? "online" : "offline"} size={6} />;
};

const NavBar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const text = useKoumeiText();
  const reducedMotion = useReducedMotion();
  const { publicInfo, localThemeSettings } = usePublicInfo();
  const { nodeList } = useNodeList();
  const { appearance, setAppearance } = useContext(ThemeContext);
  const resolvedTheme = useSystemTheme(appearance);
  const instanceMatch = useMatch("/instance/:uuid");
  const instanceUuid = instanceMatch?.params.uuid ?? null;
  const { tab: instanceTab, setTab: setInstanceTab } = useInstanceTab();

  const handleInstanceTabChange = (tab: InstanceTabKey) => {
    setInstanceTab(tab);
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const settingsDrawerId = useId();
  const hasLocalOverrides = Object.keys(localThemeSettings).length > 0;

  const activeInstanceNode = useMemo(
    () =>
      instanceUuid
        ? (nodeList?.find((item) => item.uuid === instanceUuid) ?? null)
        : null,
    [instanceUuid, nodeList],
  );

  const currentLang = i18n.language?.toLowerCase() || "";
  const isZh = currentLang.startsWith("zh");
  const siteName = publicInfo?.sitename?.trim() || "komari-theme-nova";
  const initialChar = siteName.slice(0, 1).toUpperCase();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showDockedInstance = Boolean(activeInstanceNode);

  const handleScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleToggleLang = (target: "en" | "zh") => {
    const code = target === "zh" ? "zh-CN" : "en-US";
    void i18n.changeLanguage(code);
    writeLanguageCookie(code);
  };

  const handleToggleTheme = () => {
    const nextTheme = resolvedTheme === "light" ? "dark" : "light";
    setAppearance(nextTheme);
  };

  return (
    <>
      <div className="sticky top-3 z-40 mx-auto mt-3 w-full max-w-[1560px] px-4 sm:px-8">
        <header
          className={`km-glass relative flex h-14 items-center justify-between gap-3 px-3.5 sm:px-4 transition-[background-color,border-color,box-shadow] duration-200 ${
            scrolled
              ? "border-[var(--border-strong)] bg-[var(--surface-glass-strong)] shadow-[var(--shadow-card-hover)]"
              : ""
          }`}
        >
          {/* Left: Site Avatar + Brand Name + Docked Instance Pill */}
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex min-w-0 items-center gap-2.5 text-[var(--fg)] transition-opacity hover:opacity-85 ${
                showDockedInstance ? "shrink-0" : ""
              }`}
            >
              {!avatarFailed ? (
                <img
                  src="/assets/pwa-icon.webp"
                  alt={siteName}
                  width={28}
                  height={28}
                  onError={() => setAvatarFailed(true)}
                  className="h-7 w-7 shrink-0 rounded-full border border-[var(--border)] object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[12px] font-bold text-[var(--accent-fg)]"
                >
                  {initialChar}
                </span>
              )}
              <span
                className={`truncate text-[16px] font-semibold tracking-[-0.015em] ${
                  showDockedInstance
                    ? "hidden lg:inline lg:max-w-[200px] xl:max-w-[260px]"
                    : ""
                }`}
              >
                {siteName}
              </span>
            </Link>

            <AnimatePresence initial={false}>
              {showDockedInstance && activeInstanceNode && (
                <motion.div
                  key={activeInstanceNode.uuid}
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.18,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex min-w-0 items-center gap-2.5 sm:gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="h-4 w-px shrink-0 bg-[var(--border-strong)]"
                  />
                  <button
                    type="button"
                    onClick={handleScrollToTop}
                    title={text.backToTop}
                    aria-label={`${activeInstanceNode.name} (${text.backToTop})`}
                    className="inline-flex min-w-0 cursor-pointer items-center gap-2 rounded-[8px] py-1 text-left transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <RegionFlag
                      region={activeInstanceNode.region}
                      className="!h-[14px] !w-[20px] !rounded-[3px]"
                    />
                    <span className="max-w-[150px] truncate text-[15px] font-semibold tracking-[-0.015em] text-[var(--fg)] sm:max-w-[240px] xl:max-w-[320px]">
                      {activeInstanceNode.name}
                    </span>
                    <DockedInstanceStatusDot uuid={activeInstanceNode.uuid} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {instanceUuid && (
            <div className="absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
              <InstanceTabs
                active={instanceTab}
                onChange={handleInstanceTabChange}
              />
            </div>
          )}

          {/* Right: Desktop Controls */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {/* Compact Command Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title={text.searchShortcutHint}
              aria-label={text.searchShortcutHint}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/80 px-2.5 text-[12px] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-solid)] hover:text-[var(--fg)]"
            >
              <Search size={13} className="shrink-0" />
              <kbd className="inline-flex items-center gap-0.5 font-sans font-medium">
                <Command size="1em" aria-hidden="true" />
                K
              </kbd>
            </button>

            {/* Language Switch */}
            <div className="inline-flex h-8 items-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/70 p-0.5">
              <button
                type="button"
                onClick={() => handleToggleLang("en")}
                className={`h-full cursor-pointer rounded-[8px] border px-2.5 text-[12px] transition-colors ${
                  !isZh
                    ? "border-[var(--accent-soft-border)] bg-[var(--surface-solid)] font-semibold text-[var(--accent-text)] shadow-[var(--shadow-pill)]"
                    : "border-transparent font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleToggleLang("zh")}
                className={`h-full cursor-pointer rounded-[8px] border px-2.5 text-[12px] transition-colors ${
                  isZh
                    ? "border-[var(--accent-soft-border)] bg-[var(--surface-solid)] font-semibold text-[var(--accent-text)] shadow-[var(--shadow-pill)]"
                    : "border-transparent font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                中
              </button>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={handleToggleTheme}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/70 text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-solid)] hover:text-[var(--fg)]"
              aria-label={text.toggleTheme}
            >
              {resolvedTheme === "light" ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            {/* Local Theme Settings Drawer Trigger */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t("theme.local_settings.open")}
              title={t("theme.local_settings.open")}
              aria-expanded={settingsOpen}
              aria-controls={settingsDrawerId}
              className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/70 text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-solid)] hover:text-[var(--fg)]"
            >
              <Settings size={15} aria-hidden="true" />
              {hasLocalOverrides && (
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                />
              )}
            </button>

            {/* Primary Solid Admin Button (follows managed accent) */}
            <a
              href="/admin"
              className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-[var(--accent)] px-3.5 text-[12px] font-semibold text-[var(--accent-fg)] shadow-xs transition-[filter,background-color] hover:brightness-95"
            >
              <span>{t("status.admin_panel")}</span>
              <ArrowUpRight size={13} />
            </a>
          </div>

          {/* Mobile (<768px): Compact Logo + Search + Menu */}
          <div className="flex md:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={text.searchShortcutHint}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/75 text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              <Search size={15} />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={text.menu}
              aria-expanded={mobileMenuOpen}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)]/75 text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              {mobileMenuOpen ? <X size={15} /> : <Menu size={15} />}
            </button>
          </div>
        </header>

        {instanceUuid && (
          <div className="mt-2 flex justify-center lg:hidden">
            <InstanceTabs
              active={instanceTab}
              onChange={handleInstanceTabChange}
            />
          </div>
        )}

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="km-glass mt-2 flex flex-col gap-3 p-3.5 md:hidden">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex h-8 items-center rounded-[10px] border border-[var(--border)] bg-[var(--track)]/60 p-0.5">
                <button
                  type="button"
                  onClick={() => handleToggleLang("en")}
                  className={`h-full cursor-pointer rounded-[8px] border px-2.5 text-[12px] ${
                    !isZh
                      ? "border-[var(--accent-soft-border)] bg-[var(--surface-solid)] font-semibold text-[var(--accent-text)] shadow-[var(--shadow-pill)]"
                      : "border-transparent font-medium text-[var(--fg-muted)]"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleLang("zh")}
                  className={`h-full cursor-pointer rounded-[8px] border px-2.5 text-[12px] ${
                    isZh
                      ? "border-[var(--accent-soft-border)] bg-[var(--surface-solid)] font-semibold text-[var(--accent-text)] shadow-[var(--shadow-pill)]"
                      : "border-transparent font-medium text-[var(--fg-muted)]"
                  }`}
                >
                  中
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleTheme}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--fg-muted)]"
                  aria-label={text.toggleTheme}
                >
                  {resolvedTheme === "light" ? <Moon size={15} /> : <Sun size={15} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSettingsOpen(true);
                  }}
                  aria-label={t("theme.local_settings.open")}
                  title={t("theme.local_settings.open")}
                  aria-expanded={settingsOpen}
                  aria-controls={settingsDrawerId}
                  className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--fg-muted)]"
                >
                  <Settings size={15} aria-hidden="true" />
                  {hasLocalOverrides && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                    />
                  )}
                </button>
              </div>
            </div>

            <a
              href="/admin"
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--accent)] text-[13px] font-semibold text-[var(--accent-fg)] shadow-xs transition-[filter,background-color] hover:brightness-95"
            >
              <span>{t("status.admin_panel")}</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        )}
      </div>

      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ThemeSettingsDrawer
        id={settingsDrawerId}
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
};

export default NavBar;
