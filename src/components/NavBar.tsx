import React, { useContext, useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Command, Menu, Moon, Search, Settings, Sun, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import { ThemeContext } from "@/contexts/ThemeContext";
import { useSystemTheme } from "@/hooks/useSystemTheme";
import { writeLanguageCookie } from "@/utils/language";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { CommandSearchModal } from "@/components/koumei/CommandSearchModal";
import { ThemeSettingsDrawer } from "@/components/koumei/ThemeSettingsDrawer";

const NavBar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const text = useKoumeiText();
  const { publicInfo, localThemeSettings } = usePublicInfo();
  const { appearance, setAppearance } = useContext(ThemeContext);
  const resolvedTheme = useSystemTheme(appearance);

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const settingsDrawerId = useId();
  const hasLocalOverrides = Object.keys(localThemeSettings).length > 0;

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
      <div className="sticky top-3 z-40 mx-auto w-full max-w-[1560px] px-4 sm:px-8">
        <header
          className={`km-glass flex h-14 items-center justify-between gap-3 px-3.5 sm:px-4 transition-[background-color,border-color,box-shadow] duration-200 ${
            scrolled
              ? "border-[var(--border-strong)] bg-[var(--surface-glass-strong)] shadow-[var(--shadow-card-hover)]"
              : ""
          }`}
        >
          {/* Left: Site Avatar + Brand Name */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-w-0 items-center gap-2.5 text-[var(--fg)] transition-opacity hover:opacity-85"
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
            <span className="truncate text-[16px] font-semibold tracking-[-0.015em]">
              {siteName}
            </span>
          </Link>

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
