import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Menu, Moon, Search, Sun, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import { ThemeContext } from "@/contexts/ThemeContext";
import { useNoiseProbe } from "@/hooks/useNoiseProbe";
import { useSystemTheme } from "@/hooks/useSystemTheme";
import { useNoisePreferences } from "@/lib/noise-store";
import { writeLanguageCookie } from "@/utils/language";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { StatusDot } from "@/components/koumei/StatusDot";
import { CommandSearchModal } from "@/components/koumei/CommandSearchModal";

const NavBar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const text = useKoumeiText();
  const { publicInfo } = usePublicInfo();
  const { stale } = useNoiseProbe();
  const { appearance, setAppearance } = useContext(ThemeContext);
  const resolvedTheme = useSystemTheme(appearance);
  const { setTheme, setLang } = useNoisePreferences();

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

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
    setLang(target);
  };

  const handleToggleTheme = () => {
    const nextTheme = resolvedTheme === "light" ? "dark" : "light";
    setAppearance(nextTheme);
    setTheme(nextTheme);
  };

  return (
    <>
      <div className="sticky top-3 z-40 mx-auto w-full max-w-[1560px] px-4 sm:px-8">
        <header
          className={`km-glass flex h-14 items-center justify-between gap-3 px-3.5 sm:px-4 transition-shadow duration-200 ${
            scrolled
              ? "shadow-[0_10px_34px_-12px_rgba(15,23,42,0.12)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_14px_34px_-12px_rgba(0,0,0,0.6)]"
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
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[12px] font-bold text-white"
              >
                {initialChar}
              </span>
            )}
            <span className="truncate text-[15px] font-semibold tracking-[-0.015em]">
              {siteName}
            </span>
          </Link>

          {/* Center: Desktop Command Search Entry */}
          <div className="hidden md:flex flex-1 justify-center px-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="group flex h-9 w-full max-w-[300px] lg:max-w-[340px] cursor-pointer items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-solid)]/65 px-3 text-[13px] text-[var(--fg-muted)] transition-all hover:border-[var(--border-strong)] hover:bg-[var(--surface-solid)] hover:text-[var(--fg)]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search size={14} className="shrink-0 text-[var(--fg-subtle)] group-hover:text-[var(--accent-text)]" />
                <span className="truncate">{text.searchShortcutHint}</span>
              </span>
              <kbd className="km-num shrink-0 rounded-[6px] border border-[var(--border)] bg-[var(--track)]/80 px-1.5 py-0.5 text-[11px] font-medium text-[var(--fg-muted)]">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right: Desktop Controls */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <div className="mr-1 flex items-center gap-2 rounded-[10px] px-2 py-1 text-[12px] text-[var(--fg-muted)]">
              <StatusDot status={stale ? "offline" : "accent"} size={7} />
              <span className="km-num font-medium">
                {t("status.live")} · 2s
              </span>
            </div>

            {/* Language Switch */}
            <div className="inline-flex h-8 items-center rounded-[12px] border border-[var(--border)] bg-[var(--surface-solid)]/65 p-0.5">
              <button
                type="button"
                onClick={() => handleToggleLang("en")}
                className={`h-full cursor-pointer rounded-[9px] px-2.5 text-[12px] font-medium transition-all ${
                  !isZh
                    ? "bg-[var(--surface-solid)] text-[var(--fg)] shadow-[var(--shadow-pill)]"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleToggleLang("zh")}
                className={`h-full cursor-pointer rounded-[9px] px-2.5 text-[12px] font-medium transition-all ${
                  isZh
                    ? "bg-[var(--surface-solid)] text-[var(--fg)] shadow-[var(--shadow-pill)]"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                中
              </button>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={handleToggleTheme}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface-solid)]/65 text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-solid)] hover:text-[var(--fg)]"
              aria-label="Toggle theme"
            >
              {resolvedTheme === "light" ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            {/* Primary Solid Admin Button (#2563EB, rounded 12px) */}
            <a
              href="/admin"
              className="inline-flex h-8 items-center gap-1.5 rounded-[12px] bg-[#2563EB] px-3.5 text-[12px] font-semibold text-white shadow-[0_2px_8px_-2px_rgba(37,99,235,0.45)] transition-all hover:bg-[#1D4ED8] hover:shadow-[0_4px_12px_-2px_rgba(37,99,235,0.55)]"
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
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface-solid)]/70 text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              <Search size={15} />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={text.menu}
              aria-expanded={mobileMenuOpen}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface-solid)]/70 text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              {mobileMenuOpen ? <X size={15} /> : <Menu size={15} />}
            </button>
          </div>
        </header>

          {/* Mobile Dropdown Menu */}
          {mobileMenuOpen && (
            <div className="km-glass mt-2 flex flex-col gap-3 p-3.5 md:hidden">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[12px] text-[var(--fg-muted)]">
                  <StatusDot status={stale ? "offline" : "accent"} size={7} />
                  <span className="km-num font-medium">
                    {t("status.live")} · 2s
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex h-8 items-center rounded-[12px] border border-[var(--border)] bg-[var(--track)]/60 p-0.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLang("en")}
                      className={`h-full cursor-pointer rounded-[9px] px-2.5 text-[12px] font-medium ${
                        !isZh
                          ? "bg-[var(--surface-solid)] text-[var(--fg)] shadow-[var(--shadow-pill)]"
                          : "text-[var(--fg-muted)]"
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleLang("zh")}
                      className={`h-full cursor-pointer rounded-[9px] px-2.5 text-[12px] font-medium ${
                        isZh
                          ? "bg-[var(--surface-solid)] text-[var(--fg)] shadow-[var(--shadow-pill)]"
                          : "text-[var(--fg-muted)]"
                      }`}
                    >
                      中
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleTheme}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--fg-muted)]"
                    aria-label="Toggle theme"
                  >
                    {resolvedTheme === "light" ? <Moon size={15} /> : <Sun size={15} />}
                  </button>
                </div>
              </div>

              <a
                href="/admin"
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[12px] bg-[#2563EB] text-[13px] font-semibold text-white"
              >
                <span>{t("status.admin_panel")}</span>
                <ArrowUpRight size={14} />
              </a>
            </div>
          )}
      </div>

      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

export default NavBar;
