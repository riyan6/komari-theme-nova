import defaultThemeManifest from "../../komari-theme.json";

export const LOCAL_THEME_SETTINGS_STORAGE_KEY = "komari-theme-local-settings";
export const VIEW_MODE_STORAGE_KEY = "statusViewMode";

export type ThemeLocalizedText = string | Record<string, string>;
export type ThemeSettingValue = string | number | boolean;
export type ThemeSettingsRecord = Record<string, ThemeSettingValue>;

export interface ThemeSelectOption {
  value: string;
  label: ThemeLocalizedText;
}

export type ThemeConfigFieldType =
  | "select"
  | "switch"
  | "string"
  | "number"
  | "richtext"
  | "unknown";

export interface ThemeConfigTitleItem {
  kind: "title";
  name: ThemeLocalizedText;
}

export interface ThemeConfigFieldItem {
  kind: "field";
  key: string;
  type: ThemeConfigFieldType;
  rawType: string;
  name: ThemeLocalizedText;
  help?: ThemeLocalizedText;
  placeholder?: ThemeLocalizedText;
  defaultValue?: ThemeSettingValue;
  options: ThemeSelectOption[];
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
}

export type ThemeConfigItem = ThemeConfigTitleItem | ThemeConfigFieldItem;

export interface ThemeConfigSchema {
  themeName: string;
  themeShort: string;
  configType: string;
  title?: ThemeLocalizedText;
  items: ThemeConfigItem[];
  fields: ThemeConfigFieldItem[];
  defaults: ThemeSettingsRecord;
}

const isPlainRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const parseLocalizedText = (
  value: unknown,
): ThemeLocalizedText | undefined => {
  if (typeof value === "string") {
    return value;
  }
  if (!isPlainRecord(value)) {
    return undefined;
  }
  const out: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "string") {
      out[key] = entry;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
};

const normalizeLocaleCode = (code: string): string => {
  return code.trim().replace(/_/g, "-").toLowerCase();
};

export const resolveThemeLocalizedText = (
  value: ThemeLocalizedText | undefined,
  language: string,
  fallback = "",
): string => {
  if (typeof value === "string") {
    return value || fallback;
  }
  if (!isPlainRecord(value)) {
    return fallback;
  }

  const normalizedMap = new Map<string, string>();
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "string" && entry.trim().length > 0) {
      normalizedMap.set(normalizeLocaleCode(key), entry);
    }
  }

  if (normalizedMap.size === 0) {
    return fallback;
  }

  const normLang = normalizeLocaleCode(language || "en");
  const candidates: string[] = [];
  if (normLang) {
    candidates.push(normLang);
    if (
      normLang === "zh-tw" ||
      normLang === "zh-hk" ||
      normLang === "zh-mo" ||
      normLang.startsWith("zh-hant")
    ) {
      candidates.push("zh-tw", "zh-hant", "zh-cn", "zh");
    } else if (normLang.startsWith("zh")) {
      candidates.push("zh-cn", "zh");
    } else {
      const base = normLang.split("-")[0];
      if (base) {
        candidates.push(base);
      }
    }
  }
  candidates.push("en", "zh-cn");

  for (const candidate of candidates) {
    const hit = normalizedMap.get(candidate);
    if (hit) {
      return hit;
    }
  }

  const firstEntry = normalizedMap.values().next().value;
  return firstEntry || fallback;
};

export const parseSelectOptions = (raw: unknown): ThemeSelectOption[] => {
  const options: ThemeSelectOption[] = [];
  const seen = new Set<string>();

  const pushOption = (value: string, label?: ThemeLocalizedText) => {
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    options.push({
      value: trimmed,
      label: label ?? trimmed,
    });
  };

  if (typeof raw === "string") {
    for (const part of raw.split(",")) {
      pushOption(part);
    }
    return options;
  }

  if (!Array.isArray(raw)) {
    return options;
  }

  for (const entry of raw) {
    if (typeof entry === "string") {
      pushOption(entry);
      continue;
    }
    if (!isPlainRecord(entry)) {
      continue;
    }
    const rawValue =
      typeof entry.value === "string"
        ? entry.value
        : typeof entry.value === "number" || typeof entry.value === "boolean"
          ? String(entry.value)
          : "";
    if (!rawValue.trim()) {
      continue;
    }
    const parsedLabel = parseLocalizedText(entry.label ?? entry.name);
    pushOption(rawValue, parsedLabel ?? rawValue.trim());
  }

  return options;
};

const normalizeFieldType = (rawType: string): ThemeConfigFieldType => {
  switch (rawType.trim().toLowerCase()) {
    case "select":
      return "select";
    case "switch":
      return "switch";
    case "string":
      return "string";
    case "number":
      return "number";
    case "richtext":
      return "richtext";
    default:
      return "unknown";
  }
};

export const coerceThemeSettingValue = (
  field: ThemeConfigFieldItem,
  raw: unknown,
): ThemeSettingValue | undefined => {
  if (raw === null || raw === undefined) {
    return undefined;
  }

  switch (field.type) {
    case "switch": {
      if (typeof raw === "boolean") {
        return raw;
      }
      if (typeof raw === "string") {
        const normalized = raw.trim().toLowerCase();
        if (normalized === "true") return true;
        if (normalized === "false") return false;
      }
      return undefined;
    }
    case "number": {
      if (typeof raw === "number") {
        return Number.isFinite(raw) ? raw : undefined;
      }
      if (typeof raw === "string") {
        const trimmed = raw.trim();
        if (!trimmed) return undefined;
        const parsed = Number(trimmed);
        return Number.isFinite(parsed) ? parsed : undefined;
      }
      return undefined;
    }
    case "select": {
      const candidate =
        typeof raw === "string"
          ? raw.trim()
          : typeof raw === "number" || typeof raw === "boolean"
            ? String(raw)
            : "";
      if (!candidate) {
        return undefined;
      }
      if (field.options.length === 0) {
        return candidate;
      }
      const exact = field.options.find((opt) => opt.value === candidate);
      if (exact) {
        return exact.value;
      }
      const lower = candidate.toLowerCase();
      const ci = field.options.find(
        (opt) => opt.value.toLowerCase() === lower,
      );
      return ci?.value;
    }
    case "string":
    case "richtext":
    case "unknown": {
      if (typeof raw === "string") {
        return raw;
      }
      if (typeof raw === "number" || typeof raw === "boolean") {
        return String(raw);
      }
      return undefined;
    }
  }
};

const toFiniteNumber = (value: unknown): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return undefined;
};

export const parseThemeConfigSchema = (manifest: unknown): ThemeConfigSchema => {
  const root = isPlainRecord(manifest) ? manifest : {};
  const themeName = typeof root.name === "string" ? root.name : "";
  const themeShort = typeof root.short === "string" ? root.short : "";
  const config = isPlainRecord(root.configuration) ? root.configuration : {};
  const configType = typeof config.type === "string" ? config.type : "";
  const title = parseLocalizedText(config.name);
  const rawData = Array.isArray(config.data) ? config.data : [];

  const items: ThemeConfigItem[] = [];
  const fields: ThemeConfigFieldItem[] = [];
  const defaults: ThemeSettingsRecord = {};
  const seenKeys = new Set<string>();

  for (const entry of rawData) {
    if (!isPlainRecord(entry)) {
      continue;
    }
    const rawType = typeof entry.type === "string" ? entry.type.trim() : "";
    if (rawType.toLowerCase() === "title") {
      const sectionName = parseLocalizedText(entry.name);
      if (sectionName) {
        items.push({ kind: "title", name: sectionName });
      }
      continue;
    }

    const key = typeof entry.key === "string" ? entry.key.trim() : "";
    if (!key || seenKeys.has(key)) {
      continue;
    }
    seenKeys.add(key);

    const fieldType = normalizeFieldType(rawType);
    const options = parseSelectOptions(entry.options);

    const field: ThemeConfigFieldItem = {
      kind: "field",
      key,
      type: fieldType,
      rawType: rawType || "string",
      name: parseLocalizedText(entry.name) ?? key,
      help: parseLocalizedText(entry.help),
      placeholder: parseLocalizedText(entry.placeholder),
      options,
      required: entry.required === true ? true : undefined,
      min: toFiniteNumber(entry.min),
      max: toFiniteNumber(entry.max),
      step: toFiniteNumber(entry.step),
    };

    const coercedDefault = coerceThemeSettingValue(field, entry.default);
    if (coercedDefault !== undefined) {
      field.defaultValue = coercedDefault;
      defaults[key] = coercedDefault;
    }

    items.push(field);
    fields.push(field);
  }

  return {
    themeName,
    themeShort,
    configType,
    title,
    items,
    fields,
    defaults,
  };
};

export const THEME_CONFIG_SCHEMA: ThemeConfigSchema =
  parseThemeConfigSchema(defaultThemeManifest);

export const sanitizeLocalThemeSettings = (
  raw: unknown,
  schema: ThemeConfigSchema = THEME_CONFIG_SCHEMA,
): ThemeSettingsRecord => {
  if (!isPlainRecord(raw)) {
    return {};
  }
  const fieldMap = new Map(schema.fields.map((field) => [field.key, field]));
  const result: ThemeSettingsRecord = {};

  for (const [key, value] of Object.entries(raw)) {
    const field = fieldMap.get(key);
    if (!field) continue;
    const coerced = coerceThemeSettingValue(field, value);
    if (coerced !== undefined) {
      result[key] = coerced;
    }
  }

  return result;
};

export const sanitizeRemoteThemeSettings = (
  raw: unknown,
  schema: ThemeConfigSchema = THEME_CONFIG_SCHEMA,
): Record<string, unknown> => {
  if (!isPlainRecord(raw)) {
    return {};
  }
  const fieldMap = new Map(schema.fields.map((field) => [field.key, field]));
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(raw)) {
    if (value === null || value === undefined) {
      continue;
    }
    const field = fieldMap.get(key);
    if (!field) {
      result[key] = value;
      continue;
    }
    const coerced = coerceThemeSettingValue(field, value);
    if (coerced !== undefined) {
      result[key] = coerced;
    }
  }

  return result;
};

export const mergeThemeSettings = (
  remoteRaw: unknown,
  localOverrides: ThemeSettingsRecord,
  schema: ThemeConfigSchema = THEME_CONFIG_SCHEMA,
): Record<string, unknown> => {
  return {
    ...schema.defaults,
    ...sanitizeRemoteThemeSettings(remoteRaw, schema),
    ...sanitizeLocalThemeSettings(localOverrides, schema),
  };
};

export const readLocalThemeSettings = (
  schema: ThemeConfigSchema = THEME_CONFIG_SCHEMA,
): ThemeSettingsRecord => {
  if (typeof window === "undefined") {
    return {};
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_THEME_SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    return sanitizeLocalThemeSettings(parsed, schema);
  } catch {
    return {};
  }
};

export const writeLocalThemeSettings = (
  settings: ThemeSettingsRecord,
): void => {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (Object.keys(settings).length === 0) {
      window.localStorage.removeItem(LOCAL_THEME_SETTINGS_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(
      LOCAL_THEME_SETTINGS_STORAGE_KEY,
      JSON.stringify(settings),
    );
  } catch {
    // ignore storage errors
  }
};
