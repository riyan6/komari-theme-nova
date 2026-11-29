import React from "react";
import { ApiError, api } from "@/lib/http";
import {
  LOCAL_THEME_SETTINGS_STORAGE_KEY,
  THEME_CONFIG_SCHEMA,
  VIEW_MODE_STORAGE_KEY,
  coerceThemeSettingValue,
  mergeThemeSettings,
  readLocalThemeSettings,
  sanitizeRemoteThemeSettings,
  writeLocalThemeSettings,
  type ThemeSettingValue,
  type ThemeSettingsRecord,
} from "@/lib/theme-config";
//import { useRPC2Call } from "./RPC2Context";

export interface PublicInfo {
  cors_origin_check_enabled: boolean;
  custom_body: string;
  custom_head: string;
  description: string;
  disable_password_login: boolean;
  oauth_provider: string;
  oauth_enable: boolean;
  metric_retention_days: number;
  sitename: string;
  private_site: boolean;
  theme: string;
  theme_settings: Record<string, unknown>;
  [property: string]: unknown;
}

interface Response {
  data: PublicInfo;
  message: string;
  status: string;
  [property: string]: unknown;
}

interface PublicInfoContextType {
  publicInfo: PublicInfo | null;
  themeSettings: Record<string, unknown>;
  remoteThemeSettings: Record<string, unknown>;
  localThemeSettings: ThemeSettingsRecord;
  setLocalThemeSetting: (key: string, value: ThemeSettingValue) => void;
  resetLocalThemeSetting: (key: string) => void;
  resetAllLocalThemeSettings: () => void;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const PublicInfoContext = React.createContext<PublicInfoContextType | undefined>(
  undefined,
);

const clearStoredViewMode = () => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(VIEW_MODE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};

export const PublicInfoProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [rawPublicInfo, setRawPublicInfo] = React.useState<PublicInfo | null>(
    null,
  );
  const [localThemeSettings, setLocalThemeSettings] =
    React.useState<ThemeSettingsRecord>(() => readLocalThemeSettings());
  // 挂载即发起首次请求，所以初始就是加载中（否则首帧会被当成「已加载但没有数据」）
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);
  //const { call } = useRPC2Call();
  // 公共信息使用public，避免在私有站点的情况下RPC返回401
  const refresh = React.useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const resp = await api
        .get<Response | null>("/api/public", { expectSuccess: false })
        .catch((error) => {
          throw error instanceof ApiError
            ? new Error("Failed to fetch public info")
            : error;
        });
      if (resp && resp.data) {
        setRawPublicInfo(resp.data);
      } else {
        setRawPublicInfo(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === LOCAL_THEME_SETTINGS_STORAGE_KEY
      ) {
        setLocalThemeSettings(readLocalThemeSettings());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setLocalThemeSetting = React.useCallback(
    (key: string, value: ThemeSettingValue) => {
      const field = THEME_CONFIG_SCHEMA.fields.find((item) => item.key === key);
      if (!field) return;
      const coerced = coerceThemeSettingValue(field, value);
      if (coerced === undefined) return;

      if (key === "defaultView") {
        clearStoredViewMode();
      }

      setLocalThemeSettings((prev) => {
        const next: ThemeSettingsRecord = {
          ...prev,
          [key]: coerced,
        };
        writeLocalThemeSettings(next);
        return next;
      });
    },
    [],
  );

  const resetLocalThemeSetting = React.useCallback((key: string) => {
    if (key === "defaultView") {
      clearStoredViewMode();
    }

    setLocalThemeSettings((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, key)) {
        return prev;
      }
      const next: ThemeSettingsRecord = { ...prev };
      delete next[key];
      writeLocalThemeSettings(next);
      return next;
    });
  }, []);

  const resetAllLocalThemeSettings = React.useCallback(() => {
    setLocalThemeSettings((prev) => {
      if (Object.prototype.hasOwnProperty.call(prev, "defaultView")) {
        clearStoredViewMode();
      }
      if (Object.keys(prev).length === 0) {
        return prev;
      }
      writeLocalThemeSettings({});
      return {};
    });
  }, []);

  const remoteThemeSettings = React.useMemo(
    () => sanitizeRemoteThemeSettings(rawPublicInfo?.theme_settings),
    [rawPublicInfo],
  );

  const themeSettings = React.useMemo(
    () => mergeThemeSettings(rawPublicInfo?.theme_settings, localThemeSettings),
    [rawPublicInfo, localThemeSettings],
  );

  const publicInfo = React.useMemo<PublicInfo | null>(() => {
    if (!rawPublicInfo) {
      return null;
    }
    return {
      ...rawPublicInfo,
      theme_settings: themeSettings,
    };
  }, [rawPublicInfo, themeSettings]);

  const contextValue = React.useMemo<PublicInfoContextType>(
    () => ({
      publicInfo,
      themeSettings,
      remoteThemeSettings,
      localThemeSettings,
      setLocalThemeSetting,
      resetLocalThemeSetting,
      resetAllLocalThemeSettings,
      isLoading,
      error,
      refresh,
    }),
    [
      publicInfo,
      themeSettings,
      remoteThemeSettings,
      localThemeSettings,
      setLocalThemeSetting,
      resetLocalThemeSetting,
      resetAllLocalThemeSettings,
      isLoading,
      error,
      refresh,
    ],
  );

  return (
    <PublicInfoContext.Provider value={contextValue}>
      {children}
    </PublicInfoContext.Provider>
  );
};

export const usePublicInfo = () => {
  const context = React.useContext(PublicInfoContext);
  if (!context) {
    throw new Error("usePublicInfo must be used within a PublicInfoProvider");
  }
  return context;
};
