export type ThemeMode = 'light' | 'dark' | 'system'
export type StartupView = 'launchpad' | 'apps'

export interface UiSettings {
  theme: ThemeMode
  accent: string
  zoom: number
  startup: StartupView
  closeToTray: boolean
  miniAppNotifications: boolean
}

export const ACCENTS = [
  { name: '靛蓝', value: '#6366f1' },
  { name: '蓝色', value: '#3b82f6' },
  { name: '青色', value: '#06b6d4' },
  { name: '绿色', value: '#10b981' },
  { name: '橙色', value: '#f59e0b' },
  { name: '玫红', value: '#ec4899' }
]

export const ZOOM_LEVELS = [0.9, 1, 1.1, 1.25]

const KEY = 'minidock.settings.v1'

export const DEFAULT_SETTINGS: UiSettings = {
  theme: 'system',
  accent: ACCENTS[0].value,
  zoom: 1,
  startup: 'launchpad',
  closeToTray: true,
  miniAppNotifications: true
}

export function loadSettings(): UiSettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<UiSettings>
    return { ...DEFAULT_SETTINGS, ...parsed }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: UiSettings): void {
  localStorage.setItem(KEY, JSON.stringify(settings))
}

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode !== 'system') return mode
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applySettings(settings: UiSettings): void {
  document.documentElement.dataset.theme = resolveTheme(settings.theme)
  document.documentElement.style.setProperty('--accent', settings.accent)
}
