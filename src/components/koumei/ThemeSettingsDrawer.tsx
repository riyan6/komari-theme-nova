import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import { ACCENT_OPTIONS, resolveAccentColorKey } from "@/lib/accent-store";
import {
  THEME_CONFIG_SCHEMA,
  coerceThemeSettingValue,
  resolveThemeLocalizedText,
  type ThemeConfigFieldItem,
  type ThemeSettingValue,
} from "@/lib/theme-config";

export interface ThemeSettingsDrawerProps {
  id: string;
  open: boolean;
  onClose: () => void;
}

let cachedDisplayTransitionSupport: boolean | undefined;

const canTransitionDisplay = (): boolean => {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport;
  }
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }

  const probe = document.createElement("div");
  probe.style.cssText =
    "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = "none";
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === "block";
  probe.remove();
  return cachedDisplayTransitionSupport;
};

const supportsTopLayerExit = (): boolean => {
  if (typeof window === "undefined") return false;
  return (
    Boolean(window.CSS?.supports?.("overlay", "auto")) && canTransitionDisplay()
  );
};

const isPointerOutsideDialog = (
  event: PointerEvent,
  dialog: HTMLDialogElement,
): boolean => {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
};

interface NumberConfigInputProps {
  id: string;
  field: ThemeConfigFieldItem;
  value: ThemeSettingValue | undefined;
  placeholder: string;
  helpId?: string;
  onCommit: (key: string, value: ThemeSettingValue) => void;
}

const NumberConfigInput: React.FC<NumberConfigInputProps> = ({
  id,
  field,
  value,
  placeholder,
  helpId,
  onCommit,
}) => {
  const formatValue = (val: ThemeSettingValue | undefined) =>
    val === undefined ? "" : String(val);

  const [draft, setDraft] = useState<string>(() => formatValue(value));

  useEffect(() => {
    setDraft(formatValue(value));
  }, [value]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    setDraft(raw);
    const coerced = coerceThemeSettingValue(field, raw);
    if (coerced !== undefined) {
      onCommit(field.key, coerced);
    }
  };

  const handleBlur = () => {
    const coerced = coerceThemeSettingValue(field, draft);
    if (coerced === undefined) {
      setDraft(formatValue(value));
    } else {
      setDraft(String(coerced));
    }
  };

  return (
    <input
      id={id}
      type="number"
      value={draft}
      onChange={handleChange}
      onBlur={handleBlur}
      min={field.min}
      max={field.max}
      step={field.step}
      required={field.required}
      placeholder={placeholder}
      aria-describedby={helpId}
      className="km-num h-9 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)] px-3 text-[13px] font-medium text-[var(--fg)] placeholder:text-[var(--fg-subtle)] transition-colors focus:border-[var(--accent)] focus:outline-none"
    />
  );
};

const isAccentField = (field: ThemeConfigFieldItem): boolean => {
  if (field.key !== "accentColor" || field.options.length === 0) {
    return false;
  }
  const knownKeys = new Set<string>(ACCENT_OPTIONS.map((opt) => opt.key));
  return field.options.every((opt) =>
    knownKeys.has(resolveAccentColorKey(opt.value, "blue")) &&
    ACCENT_OPTIONS.some(
      (known) =>
        known.key === opt.value.trim().toLowerCase() ||
        known.name.toLowerCase() === opt.value.trim().toLowerCase(),
    ),
  );
};

export const ThemeSettingsDrawer: React.FC<ThemeSettingsDrawerProps> = ({
  id,
  open,
  onClose,
}) => {
  const { t, i18n } = useTranslation();
  const {
    themeSettings,
    remoteThemeSettings,
    localThemeSettings,
    setLocalThemeSetting,
    resetLocalThemeSetting,
    resetAllLocalThemeSettings,
  } = usePublicInfo();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const closingRef = useRef(false);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const language = i18n.language || "en";

  const closeDrawer = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open || closingRef.current) {
      return;
    }

    if (supportsTopLayerExit()) {
      dialog.close();
      return;
    }

    closingRef.current = true;
    dialog.setAttribute("data-closing", "");

    const finalize = async () => {
      try {
        const animations = dialog.getAnimations({ subtree: true });
        if (animations.length > 0) {
          await Promise.race([
            Promise.allSettled(animations.map((anim) => anim.finished)),
            new Promise<void>((resolve) => window.setTimeout(resolve, 500)),
          ]);
        }
      } finally {
        closingRef.current = false;
        if (!dialog.hasAttribute("data-closing")) {
          return;
        }
        dialog.removeAttribute("data-closing");
        if (dialog.open) {
          dialog.close();
        }
      }
    };

    void finalize();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      closingRef.current = false;
      dialog.removeAttribute("data-closing");
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      closeDrawer();
    }
  }, [open, closeDrawer]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      closingRef.current = false;
      dialog.removeAttribute("data-closing");
      onClose();
    };

    const handleCancel = (event: Event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("cancel", handleCancel);

    // Fallback for browsers without <dialog closedby="any"> support (e.g. Safari)
    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;

      const handlePointerDown = (event: PointerEvent) => {
        pressedOutside = isPointerOutsideDialog(event, dialog);
      };

      const handlePointerUp = (event: PointerEvent) => {
        if (pressedOutside && isPointerOutsideDialog(event, dialog)) {
          closeDrawer();
        }
        pressedOutside = false;
      };

      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("cancel", handleCancel);
      cleanupFallback?.();
    };
  }, [closeDrawer, onClose]);

  const localOverrideKeys = Object.keys(localThemeSettings);
  const localOverrideCount = localOverrideKeys.length;
  const drawerTitle = resolveThemeLocalizedText(
    THEME_CONFIG_SCHEMA.title,
    language,
    t("theme.local_settings.title"),
  );

  const renderFieldControl = (
    field: ThemeConfigFieldItem,
    label: string,
    helpText: string,
  ) => {
    const inputId = `${baseId}-field-${field.key}`;
    const helpId = helpText ? `${baseId}-help-${field.key}` : undefined;
    const rawCurrent = themeSettings[field.key];
    const currentValue = coerceThemeSettingValue(field, rawCurrent);
    const placeholder = resolveThemeLocalizedText(
      field.placeholder,
      language,
      "",
    );

    const isLocalOverride = Object.prototype.hasOwnProperty.call(
      localThemeSettings,
      field.key,
    );
    const hasRemoteValue = Object.prototype.hasOwnProperty.call(
      remoteThemeSettings,
      field.key,
    );

    const statusBadge = isLocalOverride ? (
      <span className="inline-flex items-center rounded-full border border-[var(--accent-soft-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-text)]">
        {t("theme.local_settings.badge_local")}
      </span>
    ) : hasRemoteValue ? (
      <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--track)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-muted)]">
        {t("theme.local_settings.badge_remote")}
      </span>
    ) : null;

    const resetButton = isLocalOverride ? (
      <button
        type="button"
        onClick={() => resetLocalThemeSetting(field.key)}
        aria-label={t("theme.local_settings.reset_field", { name: label })}
        title={t("theme.local_settings.reset_field", { name: label })}
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
      >
        <RotateCcw size={13} aria-hidden="true" />
      </button>
    ) : null;

    if (field.type === "switch") {
      const checked = currentValue === true;
      return (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-solid)]/65 p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor={inputId}
                  className="cursor-pointer text-[13px] font-semibold text-[var(--fg)]"
                >
                  {label}
                </label>
                {statusBadge}
              </div>
              {helpText && (
                <p
                  id={helpId}
                  className="mt-1 text-[12px] leading-relaxed text-[var(--fg-muted)]"
                >
                  {helpText}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2 pt-0.5">
              {resetButton}
              <input
                id={inputId}
                type="checkbox"
                role="switch"
                checked={checked}
                aria-describedby={helpId}
                onChange={(e) =>
                  setLocalThemeSetting(field.key, e.target.checked)
                }
                className="km-switch"
              />
            </div>
          </div>
        </div>
      );
    }

    if (field.type === "select" && isAccentField(field)) {
      const selectedStr =
        typeof currentValue === "string"
          ? currentValue
          : String(field.defaultValue ?? "");
      return (
        <fieldset
          aria-describedby={helpId}
          className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-solid)]/65 p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <legend className="text-[13px] font-semibold text-[var(--fg)]">
                {label}
              </legend>
              {statusBadge}
            </div>
            {resetButton}
          </div>
          {helpText && (
            <p
              id={helpId}
              className="mt-1 text-[12px] leading-relaxed text-[var(--fg-muted)]"
            >
              {helpText}
            </p>
          )}
          <div className="mt-3 grid grid-cols-5 gap-2">
            {field.options.map((opt) => {
              const accentKey = resolveAccentColorKey(opt.value, "blue");
              const meta =
                ACCENT_OPTIONS.find((item) => item.key === accentKey) ??
                ACCENT_OPTIONS[0];
              const optionLabel = resolveThemeLocalizedText(
                opt.label,
                language,
                opt.value,
              );
              const isSelected =
                selectedStr.trim().toLowerCase() === opt.value.toLowerCase();
              const radioId = `${inputId}-${opt.value}`;

              return (
                <label
                  key={opt.value}
                  htmlFor={radioId}
                  className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-[10px] border px-1.5 py-2 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent)] ${
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                      : "border-[var(--border)] bg-[var(--surface-solid)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                  }`}
                >
                  <input
                    id={radioId}
                    type="radio"
                    name={`${baseId}-${field.key}`}
                    value={opt.value}
                    checked={isSelected}
                    onChange={() => setLocalThemeSetting(field.key, opt.value)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 items-center justify-center rounded-full shadow-xs"
                    style={{ backgroundColor: meta.metaThemeColor }}
                  >
                    {isSelected && (
                      <Check size={12} className="text-white" strokeWidth={2.5} />
                    )}
                  </span>
                  <span className="w-full truncate text-[11px] font-medium">
                    {optionLabel}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      );
    }

    if (
      field.type === "select" &&
      field.options.length >= 2 &&
      field.options.length <= 3 &&
      field.options.every(
        (opt) =>
          resolveThemeLocalizedText(opt.label, language, opt.value).length <= 16,
      )
    ) {
      const selectedStr =
        typeof currentValue === "string"
          ? currentValue
          : String(field.defaultValue ?? "");
      return (
        <fieldset
          aria-describedby={helpId}
          className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-solid)]/65 p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <legend className="text-[13px] font-semibold text-[var(--fg)]">
                {label}
              </legend>
              {statusBadge}
            </div>
            {resetButton}
          </div>
          {helpText && (
            <p
              id={helpId}
              className="mt-1 text-[12px] leading-relaxed text-[var(--fg-muted)]"
            >
              {helpText}
            </p>
          )}
          <div
            className="mt-3 grid gap-1.5 rounded-[10px] bg-[var(--track)] p-1"
            style={{
              gridTemplateColumns: `repeat(${field.options.length}, minmax(0, 1fr))`,
            }}
          >
            {field.options.map((opt) => {
              const optionLabel = resolveThemeLocalizedText(
                opt.label,
                language,
                opt.value,
              );
              const isSelected =
                selectedStr.trim().toLowerCase() === opt.value.toLowerCase();
              const radioId = `${inputId}-${opt.value}`;

              return (
                <label
                  key={opt.value}
                  htmlFor={radioId}
                  className={`flex h-8 cursor-pointer items-center justify-center rounded-[8px] px-2 text-center text-[12px] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent)] ${
                    isSelected
                      ? "bg-[var(--surface-solid)] font-semibold text-[var(--fg)] shadow-[var(--shadow-pill)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <input
                    id={radioId}
                    type="radio"
                    name={`${baseId}-${field.key}`}
                    value={opt.value}
                    checked={isSelected}
                    onChange={() => setLocalThemeSetting(field.key, opt.value)}
                    className="sr-only"
                  />
                  <span className="truncate">{optionLabel}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      );
    }

    return (
      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-solid)]/65 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={inputId}
              className="text-[13px] font-semibold text-[var(--fg)]"
            >
              {label}
            </label>
            {statusBadge}
          </div>
          {resetButton}
        </div>
        {helpText && (
          <p
            id={helpId}
            className="mt-1 text-[12px] leading-relaxed text-[var(--fg-muted)]"
          >
            {helpText}
          </p>
        )}

        <div className="mt-2.5">
          {field.type === "select" ? (
            <div className="relative">
              <select
                id={inputId}
                value={
                  typeof currentValue === "string"
                    ? currentValue
                    : String(field.defaultValue ?? "")
                }
                aria-describedby={helpId}
                required={field.required}
                onChange={(e) => setLocalThemeSetting(field.key, e.target.value)}
                className="h-9 w-full cursor-pointer appearance-none rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)] pl-3 pr-8 text-[13px] font-medium text-[var(--fg)] transition-colors focus:border-[var(--accent)] focus:outline-none"
              >
                {field.options.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    className="bg-[var(--surface-solid)] text-[var(--fg)]"
                  >
                    {resolveThemeLocalizedText(opt.label, language, opt.value)}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-muted)]"
              />
            </div>
          ) : field.type === "number" ? (
            <NumberConfigInput
              id={inputId}
              field={field}
              value={currentValue}
              placeholder={placeholder}
              helpId={helpId}
              onCommit={setLocalThemeSetting}
            />
          ) : field.type === "richtext" ? (
            <textarea
              id={inputId}
              rows={4}
              value={typeof currentValue === "string" ? currentValue : ""}
              onChange={(e) => setLocalThemeSetting(field.key, e.target.value)}
              placeholder={placeholder}
              required={field.required}
              aria-describedby={helpId}
              className="w-full resize-y rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)] px-3 py-2 text-[13px] leading-relaxed text-[var(--fg)] placeholder:text-[var(--fg-subtle)] transition-colors focus:border-[var(--accent)] focus:outline-none"
            />
          ) : (
            <input
              id={inputId}
              type="text"
              value={
                currentValue !== undefined ? String(currentValue) : ""
              }
              onChange={(e) => setLocalThemeSetting(field.key, e.target.value)}
              placeholder={placeholder}
              required={field.required}
              aria-describedby={helpId}
              className="h-9 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)] px-3 text-[13px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)] transition-colors focus:border-[var(--accent)] focus:outline-none"
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-labelledby={titleId}
      className="km-settings-drawer"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--accent-soft-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
          >
            <SlidersHorizontal size={15} />
          </span>
          <div className="min-w-0">
            <h1
              id={titleId}
              className="truncate text-[16px] font-semibold tracking-[-0.015em] text-[var(--fg)]"
            >
              {drawerTitle}
            </h1>
            <p className="mt-0.5 text-[12px] leading-snug text-[var(--fg-muted)]">
              {t("theme.local_settings.subtitle")}
            </p>
          </div>
        </div>
        <button
          type="button"
          autoFocus
          onClick={closeDrawer}
          aria-label={t("theme.local_settings.close")}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Configuration Form */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {THEME_CONFIG_SCHEMA.fields.length === 0 ? (
          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-solid)]/65 p-6 text-center text-[13px] text-[var(--fg-muted)]">
            {t("theme.no_config")}
          </div>
        ) : (
          THEME_CONFIG_SCHEMA.items.map((item, idx) => {
            if (item.kind === "title") {
              const sectionTitle = resolveThemeLocalizedText(
                item.name,
                language,
                "",
              );
              return (
                <h2
                  key={`title-${idx}`}
                  className="pt-1 text-[12px] font-semibold tracking-[0.04em] uppercase text-[var(--fg-muted)]"
                >
                  {sectionTitle}
                </h2>
              );
            }

            const label = resolveThemeLocalizedText(
              item.name,
              language,
              item.key,
            );
            const helpText = resolveThemeLocalizedText(
              item.help,
              language,
              "",
            );

            return (
              <React.Fragment key={item.key}>
                {renderFieldControl(item, label, helpText)}
              </React.Fragment>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface-solid)]/75 px-5 py-3.5">
        <span className="km-num text-[12px] font-medium text-[var(--fg-muted)]">
          {localOverrideCount > 0
            ? t("theme.local_settings.overrides_count", {
                count: localOverrideCount,
              })
            : t("theme.local_settings.following_remote")}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={localOverrideCount === 0}
            onClick={resetAllLocalThemeSettings}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[10px] border px-3 text-[12px] font-medium transition-colors ${
              localOverrideCount === 0
                ? "cursor-not-allowed border-[var(--border)] bg-transparent text-[var(--fg-subtle)] opacity-50"
                : "cursor-pointer border-[var(--border-strong)] bg-[var(--surface-solid)] text-[var(--fg)] hover:border-[var(--accent)]"
            }`}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>{t("theme.local_settings.reset_all")}</span>
          </button>
          <button
            type="button"
            onClick={closeDrawer}
            className="inline-flex h-8 cursor-pointer items-center rounded-[10px] bg-[var(--accent)] px-3.5 text-[12px] font-semibold text-[var(--accent-fg)] shadow-xs transition-[filter,background-color] hover:brightness-95"
          >
            {t("theme.local_settings.done")}
          </button>
        </div>
      </div>
    </dialog>
  );
};
