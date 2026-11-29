import { invoke } from '@tauri-apps/api/core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { appById, DEFAULT_PINNED, setUserApps, type MiniApp } from './catalog'
import { AppsPage } from './components/AppsPage'
import { AppIcon } from './components/AppIcon'
import { Launchpad } from './components/Launchpad'
import { InstallDialog } from './components/InstallDialog'
import { SettingsPage } from './components/SettingsPage'
import { ManageDialog } from './components/ManageDialog'
import { WindowControls } from './components/WindowControls'
import { applySettings, loadSettings, resolveTheme, saveSettings, type UiSettings } from './settings'
import type { UserApp } from './userApps'

const TAB_BAR_HEIGHT = 44
const TABS_KEY = 'minidock.tabs.v1'
const MAX_TAB_ICON = 18

function webviewLabel(appId: string): string {
  return `app-${appId.replace(/[^A-Za-z0-9_\/:\-]/g, '-')}`
}

const LEGACY_IDS: Record<string, string> = {
  chatgpt: 'openai',
  claude: 'anthropic',
  kimi: 'moonshot',
  qwen: 'qwenlm',
  copilot: 'github-copilot',
  yuanbao: 'tencent-yuanbao',
  mistral: 'lechat'
}

interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

interface PersistedState {
  pinned: string[]
  theme: string
}

interface Paths {
  dataDir: string
  logsDir: string
}

type TabKind = 'launchpad' | 'apps' | 'app'

interface Tab {
  id: string
  kind: TabKind
  title: string
  appId?: string
}

interface RestoredTabs {
  apps: string[]
  active: string | null
}

function viewportBounds(): Bounds {
  return {
    x: 0,
    y: TAB_BAR_HEIGHT,
    width: Math.max(1, window.innerWidth),
    height: Math.max(1, window.innerHeight - TAB_BAR_HEIGHT)
  }
}

function loadRestoredTabs(): RestoredTabs {
  try {
    const raw = localStorage.getItem(TABS_KEY)
    if (!raw) return { apps: [], active: null }
    const parsed = JSON.parse(raw) as Partial<RestoredTabs>
    return {
      apps: Array.isArray(parsed.apps) ? parsed.apps.filter((id): id is string => typeof id === 'string') : [],
      active: typeof parsed.active === 'string' ? parsed.active : null
    }
  } catch {
    return { apps: [], active: null }
  }
}

function GridIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor">
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </svg>
  )
}

function MiniAppsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="4" width="18" height="16" rx="4" />
      <path d="M3 9h18" />
      <circle cx="7.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}

function CloseIcon({ size = 10 }: { size?: number }) {
  return (
    <svg viewBox="0 0 12 12" width={size} height={size} aria-hidden="true" stroke="currentColor" strokeWidth="1.1">
      <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
    </svg>
  )
}

function GearIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 8.96 4.6 1.7 1.7 0 0 0 10 3.04V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.11 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V10a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z" />
    </svg>
  )
}

function TabBar({
  tabs,
  activeId,
  onSelect,
  onClose,
  onAdd
}: {
  tabs: Tab[]
  activeId: string
  onSelect: (id: string) => void
  onClose: (id: string) => void
  onAdd: () => void
}) {
  return (
    <header className="tabbar" data-tauri-drag-region>
      <div className="tabs">
        {tabs.map((tab) => {
          const app = tab.appId ? appById(tab.appId) : undefined
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={activeId === tab.id}
              tabIndex={0}
              className={`tab ${activeId === tab.id ? 'active' : ''}`}
              onClick={() => onSelect(tab.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') onSelect(tab.id)
              }}>
              <span className="tab-icon">
                {tab.kind === 'launchpad' && <GridIcon size={14} />}
                {tab.kind === 'apps' && <MiniAppsIcon size={14} />}
                {app && <AppIcon app={app} size={MAX_TAB_ICON} />}
              </span>
              <span className="tab-title">{tab.title}</span>
              <button
                className="tab-close"
                title="关闭"
                onClick={(event) => {
                  event.stopPropagation()
                  onClose(tab.id)
                }}>
                <CloseIcon />
              </button>
            </div>
          )
        })}
        <button className="tab-add" title="添加小程序" onClick={onAdd}>
          +
        </button>
      </div>
      <WindowControls />
    </header>
  )
}

function Sidebar({
  activeView,
  onNavigate,
  onSettings
}: {
  activeView: string | null
  onNavigate: (view: 'launchpad' | 'apps') => void
  onSettings: () => void
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <button
          className={`sidebar-item ${activeView === 'launchpad' ? 'active' : ''}`}
          title="启动台"
          onClick={() => onNavigate('launchpad')}>
          <GridIcon size={20} />
        </button>
      </div>
      <div className="sidebar-bottom">
        <button className="sidebar-item" title="设置" onClick={onSettings}>
          <GearIcon size={20} />
        </button>
      </div>
    </aside>
  )
}

export default function App() {
  const [settings, setSettings] = useState<UiSettings>(loadSettings)
  const [pinned, setPinned] = useState<string[]>([])
  const [ready, setReady] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [paths, setPaths] = useState<Paths | null>(null)
  const [userApps, setUserAppsState] = useState<UserApp[]>([])
  const [dialog, setDialog] = useState<{ kind: 'install' | 'update' | 'manage'; appId?: string } | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const restored = useMemo(loadRestoredTabs, [])

  const [tabs, setTabs] = useState<Tab[]>(() => {
    const base: Tab[] = [
      { id: 'launchpad', kind: 'launchpad', title: '启动台' },
      { id: 'apps', kind: 'apps', title: '小程序' }
    ]
    for (const appId of restored.apps) {
      const app = appById(appId)
      if (app) base.push({ id: `app-${app.id}`, kind: 'app', title: app.name, appId: app.id })
    }
    return base
  })

  const initialActive = useMemo(() => {
    if (restored.active && tabs.some((tab) => tab.id === restored.active)) return restored.active
    return settings.startup === 'apps' ? 'apps' : 'launchpad'
  }, [restored.active, settings.startup, tabs])

  const [activeId, setActiveId] = useState(initialActive)
  const syncedInitial = useRef(false)

  const activeTab = tabs.find((tab) => tab.id === activeId)
  const activeApp = activeTab?.kind === 'app' && activeTab.appId ? appById(activeTab.appId) : undefined
  const activeView = activeTab?.kind === 'launchpad' || activeTab?.kind === 'apps' ? activeTab.id : null

  const persistTabs = useCallback((nextTabs: Tab[], nextActive: string) => {
    const apps = nextTabs.filter((tab) => tab.kind === 'app').map((tab) => tab.appId).filter(Boolean)
    localStorage.setItem(TABS_KEY, JSON.stringify({ apps, active: nextActive }))
  }, [])

  useEffect(() => {
    applySettings(settings)
    saveSettings(settings)
    void invoke('set_zoom', { scale: settings.zoom }).catch(() => undefined)
    void invoke('set_close_to_tray', { enabled: settings.closeToTray }).catch(() => undefined)
    void invoke('set_notifications_enabled', { enabled: settings.miniAppNotifications }).catch(() => undefined)
  }, [settings])

  useEffect(() => {
    if (settings.theme !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applySettings(settings)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [settings])

  useEffect(() => {
    void invoke<Paths>('get_paths')
      .then(setPaths)
      .catch((error) => console.warn('get_paths failed', error))
  }, [])

  const refreshUserApps = useCallback(async () => {
    try {
      const list = await invoke<UserApp[]>('list_user_apps')
      setUserAppsState(list)
      const palette = ['#5B6CFF', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899']
      setUserApps(
        list
          .filter((app) => Boolean(app.entryUrl || app.url))
          .map((app, index) => ({
            id: app.id,
            name: app.name,
            url: app.entryUrl ?? app.url ?? '',
            icon: app.iconUrl ?? undefined,
            iconLight: app.iconUrl ?? undefined,
            color: palette[index % palette.length],
            source: app.source
          }))
      )
    } catch (error) {
      console.warn('list_user_apps failed', error)
    }
  }, [])

  useEffect(() => {
    void refreshUserApps()
  }, [refreshUserApps])

  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => setToastMessage(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  useEffect(() => {
    void (async () => {
      try {
        const state = await invoke<PersistedState>('load_state')
        const migrated = state.pinned
          .map((id) => LEGACY_IDS[id] ?? id)
          .filter((id) => Boolean(appById(id)))
        setPinned(migrated)
      } catch (error) {
        console.warn('load_state failed', error)
        setPinned(DEFAULT_PINNED)
      } finally {
        setReady(true)
      }
    })()
  }, [])

  const updatePinned = useCallback(
    (next: string[]) => {
      setPinned(next)
      void invoke('save_state', {
        state: { pinned: next, theme: resolveTheme(settings.theme) }
      }).catch((error) => console.warn('save_state failed', error))
    },
    [settings.theme]
  )

  const showApp = useCallback(
    async (app: MiniApp) => {
      setSettingsOpen(false)
      setActiveId(`app-${app.id}`)
      setTabs((current) =>
        current.some((tab) => tab.id === `app-${app.id}`)
          ? current
          : [...current, { id: `app-${app.id}`, kind: 'app', title: app.name, appId: app.id }]
      )
      await invoke('show_app', {
        label: webviewLabel(app.id),
        appId: app.id,
        url: app.url,
        bounds: viewportBounds()
      }).catch((error) => console.error('show_app failed', error))
      await invoke('set_zoom', { scale: settings.zoom }).catch(() => undefined)
    },
    [settings.zoom]
  )

  const focusView = useCallback((view: 'launchpad' | 'apps') => {
    setSettingsOpen(false)
    setActiveId(view)
    setTabs((current) =>
      current.some((tab) => tab.id === view)
        ? current
        : [{ id: view, kind: view, title: view === 'apps' ? '小程序' : '启动台' }, ...current]
    )
    void invoke('hide_apps').catch(() => undefined)
  }, [])

  const closeTab = useCallback(
    (id: string) => {
      const index = tabs.findIndex((tab) => tab.id === id)
      if (index < 0) return
      const tab = tabs[index]
      if (tab.kind === 'app' && tab.appId) {
        void invoke('close_app', { label: webviewLabel(tab.appId) }).catch(() => undefined)
      }
      const nextTabs = tabs.filter((candidate) => candidate.id !== id)
      if (nextTabs.length === 0) {
        const launchpad: Tab = { id: 'launchpad', kind: 'launchpad', title: '启动台' }
        setTabs([launchpad])
        setActiveId('launchpad')
        persistTabs([launchpad], 'launchpad')
        void invoke('hide_apps').catch(() => undefined)
        return
      }
      setTabs(nextTabs)
      if (activeId === id) {
        const fallback = nextTabs[Math.max(0, index - 1)]
        setActiveId(fallback.id)
        const app = fallback.kind === 'app' && fallback.appId ? appById(fallback.appId) : undefined
        if (app) void showApp(app)
        else void invoke('hide_apps').catch(() => undefined)
      }
      persistTabs(nextTabs, activeId === id ? nextTabs[Math.max(0, index - 1)].id : activeId)
    },
    [activeId, persistTabs, showApp, tabs]
  )

  const openSettings = useCallback(() => {
    setSettingsOpen(true)
    void invoke('hide_apps').catch(() => undefined)
  }, [])

  const closeSettings = useCallback(() => {
    setSettingsOpen(false)
    if (activeApp) void showApp(activeApp)
  }, [activeApp, showApp])

  // Restore the saved active mini app once, after the catalog and state are ready.
  useEffect(() => {
    if (!ready || syncedInitial.current) return
    syncedInitial.current = true
    if (activeApp) void showApp(activeApp)
    else void invoke('hide_apps').catch(() => undefined)
  }, [activeApp, ready, showApp])

  useEffect(() => {
    persistTabs(tabs, activeId)
  }, [activeId, persistTabs, tabs])

  useEffect(() => {
    if (!activeApp || settingsOpen) return
    const onResize = () => {
      void invoke('layout_apps', { bounds: viewportBounds() }).catch(() => undefined)
    }
    window.addEventListener('resize', onResize)
    onResize()
    return () => window.removeEventListener('resize', onResize)
  }, [activeApp, settingsOpen])

  const togglePin = useCallback(
    (app: MiniApp) => {
      updatePinned(pinned.includes(app.id) ? pinned.filter((id) => id !== app.id) : [...pinned, app.id])
    },
    [pinned, updatePinned]
  )

  const pinnedApps = useMemo(
    () => pinned.map((id) => appById(id)).filter((app): app is MiniApp => Boolean(app)),
    [pinned]
  )

  const managedApp = dialog?.appId ? userApps.find((app) => app.id === dialog.appId) : undefined

  if (settingsOpen) {
    return (
      <SettingsPage
        settings={settings}
        paths={paths}
        onChange={setSettings}
        onBack={closeSettings}
        onOpenPath={(path) => void invoke('open_path', { path }).catch((error) => console.warn(error))}
        onOpenUrl={(url) => void invoke('open_url', { url }).catch((error) => console.warn(error))}
      />
    )
  }

  return (
    <div className="shell">
      {!activeApp && <Sidebar activeView={activeView} onNavigate={focusView} onSettings={openSettings} />}
      <div className="workspace">
        <TabBar
          tabs={tabs}
          activeId={activeId}
          onSelect={(id) => {
            const tab = tabs.find((candidate) => candidate.id === id)
            if (!tab) return
            if (tab.kind === 'app' && tab.appId) {
              const app = appById(tab.appId)
              if (app) void showApp(app)
            } else if (tab.kind === 'launchpad' || tab.kind === 'apps') {
              focusView(tab.kind)
            }
          }}
          onClose={closeTab}
          onAdd={() => focusView('apps')}
        />

        {activeTab?.kind === 'launchpad' && (
          <Launchpad
            apps={pinnedApps}
            onOpen={(app) => void showApp(app)}
            onUnpin={(app) => updatePinned(pinned.filter((id) => id !== app.id))}
            onAdd={() => focusView('apps')}
          />
        )}
        {activeTab?.kind === 'apps' && (
          <AppsPage
            pinned={pinned}
            onOpen={(app) => void showApp(app)}
            onTogglePin={togglePin}
            onAddUrl={() => setDialog({ kind: 'install' })}
            onInstall={() => setDialog({ kind: 'install' })}
            onManage={(app) => setDialog({ kind: 'manage', appId: app.id })}
          />
        )}
        {activeTab?.kind === 'app' && <div className="app-underlay" />}
      </div>

      {dialog?.kind === 'install' && (
        <InstallDialog
          onClose={() => setDialog(null)}
          onDone={(message) => {
            setToastMessage(message)
            void refreshUserApps()
          }}
        />
      )}
      {dialog?.kind === 'update' && managedApp && (
        <InstallDialog
          existing={managedApp}
          onClose={() => setDialog({ kind: 'manage', appId: managedApp.id })}
          onDone={(message) => {
            setToastMessage(message)
            void refreshUserApps()
          }}
        />
      )}
      {dialog?.kind === 'manage' && managedApp && (
        <ManageDialog
          app={managedApp}
          onClose={() => setDialog(null)}
          onChanged={(message) => {
            setToastMessage(message)
            void refreshUserApps()
          }}
          onUpdate={() => setDialog({ kind: 'update', appId: managedApp.id })}
        />
      )}
      {toastMessage && <div className="app-toast">{toastMessage}</div>}

      {!ready && <div className="boot">MiniDock</div>}
    </div>
  )
}
