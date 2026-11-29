export type AccentColorKey = 'blue' | 'indigo' | 'emerald' | 'violet' | 'amber'

export interface AccentOption {
  key: AccentColorKey
  name: string
  metaThemeColor: string
}

export const ACCENT_OPTIONS: AccentOption[] = [
  {
    key: 'blue',
    name: 'Blue',
    metaThemeColor: '#2563EB',
  },
  {
    key: 'indigo',
    name: 'Indigo',
    metaThemeColor: '#4F46E5',
  },
  {
    key: 'emerald',
    name: 'Emerald',
    metaThemeColor: '#059669',
  },
  {
    key: 'violet',
    name: 'Violet',
    metaThemeColor: '#7C3AED',
  },
  {
    key: 'amber',
    name: 'Amber',
    metaThemeColor: '#D97706',
  },
]

/** 默认主题强调色（与 komari-theme.json 中 accentColor 的默认值保持一致） */
export const DEFAULT_ACCENT_COLOR: AccentColorKey = 'blue'

/** 把配置里的颜色名（或 key）解析成内部主题色 key，未知值回退到指定默认色。 */
export const resolveAccentColorKey = (
  value: unknown,
  fallback: AccentColorKey = DEFAULT_ACCENT_COLOR,
): AccentColorKey => {
  if (typeof value !== 'string') return fallback
  const normalized = value.trim().toLowerCase()
  if (!normalized) return fallback
  const match = ACCENT_OPTIONS.find(
    (option) =>
      option.key === normalized || option.name.toLowerCase() === normalized,
  )
  return match?.key ?? fallback
}

/** 应用主题强调色：写入 html[data-accent] 并同步更新 meta[name="theme-color"]。 */
export const applyThemeAccent = (accent: AccentColorKey) => {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-accent', accent)
  const option =
    ACCENT_OPTIONS.find((item) => item.key === accent) ?? ACCENT_OPTIONS[0]
  const metaTheme = document.querySelector('meta[name="theme-color"]')
  if (metaTheme) {
    metaTheme.setAttribute('content', option.metaThemeColor)
  }
}
