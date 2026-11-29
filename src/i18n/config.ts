import i18next, { type BackendModule, type ReadCallback } from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import {
  LANGUAGE_STORAGE_KEY,
  readStoredLanguage,
  writeLanguageCookie,
} from "@/utils/language";

type LocaleKey = "en" | "zh_CN" | "zh_TW" | "ja_JP" | "id_ID";

type LocalePayload = Record<string, unknown>;

const localeLoaders: Record<LocaleKey, () => Promise<{ default: LocalePayload }>> = {
  en: () => import("./locales/en.json"),
  zh_CN: () => import("./locales/zh_CN.json"),
  zh_TW: () => import("./locales/zh_TW.json"),
  ja_JP: () => import("./locales/ja_JP.json"),
  id_ID: () => import("./locales/id_ID.json"),
};

const localePromiseCache = new Map<LocaleKey, Promise<LocalePayload>>();

function resolveLocaleKey(language?: string | null): LocaleKey {
  const normalized = (language ?? "").trim().replace(/_/g, "-").toLowerCase();
  if (
    normalized === "zh-tw" ||
    normalized === "zh-hk" ||
    normalized === "zh-mo" ||
    normalized.startsWith("zh-hant")
  ) {
    return "zh_TW";
  }
  if (
    normalized === "zh" ||
    normalized === "zh-cn" ||
    normalized === "zh-sg" ||
    normalized.startsWith("zh-hans") ||
    normalized.startsWith("zh")
  ) {
    return "zh_CN";
  }
  if (normalized.startsWith("ja")) {
    return "ja_JP";
  }
  if (normalized.startsWith("id")) {
    return "id_ID";
  }
  return "en";
}

function loadLocaleData(localeKey: LocaleKey): Promise<LocalePayload> {
  const cached = localePromiseCache.get(localeKey);
  if (cached) return cached;

  const promise = localeLoaders[localeKey]()
    .then((mod) => mod.default)
    .catch((err) => {
      localePromiseCache.delete(localeKey);
      throw err;
    });
  localePromiseCache.set(localeKey, promise);
  return promise;
}

const localeBackend: BackendModule = {
  type: "backend",
  init() {},
  read(language: string, _namespace: string, callback: ReadCallback) {
    const localeKey = resolveLocaleKey(language);
    loadLocaleData(localeKey)
      .then((data) => callback(null, data))
      .catch((err: unknown) =>
        callback(err instanceof Error ? err : new Error(String(err)), false),
      );
  },
};

writeLanguageCookie(readStoredLanguage());

i18next.on("languageChanged", (language) => {
  writeLanguageCookie(language);
});

const i18n = i18next;

export const i18nReady: Promise<unknown> = i18n
  .use(localeBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    load: "currentOnly",
    fallbackLng: (code) => {
      const locale = resolveLocaleKey(code);
      return locale === "en" || locale === "zh_CN" ? [] : ["en-US"];
    },
    interpolation: {
      escapeValue: false, // React handles XSS
    },
    react: {
      useSuspense: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
    },
  })
  .catch((err) => {
    console.error("Failed to initialize i18n:", err);
  });

export default i18n;
