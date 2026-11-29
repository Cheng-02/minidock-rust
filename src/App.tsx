import { invoke } from '@tauri-apps/api/core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { appById, CATALOG, DEFAULT_PINNED, type MiniApp } from './catalog'

const TAB_BAR_HEIGHT = 48

interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

interface PersistedState {
  pinned: string[]
  theme: 'dark' | 'light'
}

interface OpenTab {
  id: string
  name: string
}

function viewportBounds(): Bounds {
  return {
    x: 0,
    y: TAB_BAR_HEIGHT,
    width: Math.max(1, window.innerWidth),
    height: Math.max(1, window.innerHeight - TAB_BAR_HEIGHT)
  }
}

function initial(name: string): string {
  return Array.from(name.trim())[0]?.toUpperCase() ?? '?'
}

function AppIcon({ app, size = 44 }: { app: MiniApp; size?: number }) {
  const [failed, setFailed] = useState(false)

  return (
    <span
      className="app-icon"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: failed ? app.color : 'var(--tile)',
        color: failed ? '#fff' : 'var(--text)',
        fontSize: Math.round(size * 0.38)
      }}>
      {failed ? initial(app.name) : <img src={app.icon} alt="" onError={() => setFailed(true)} />}
    </span>
  )
}

export default function App() {
  const [pinned, setPinned] = useState<string[]>(DEFAULT_PINNED)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [tabs, setTabs] = useState<OpenTab[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const loaded = useRef(false)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    void (async () => {
      try {
        const state = await invoke<PersistedState>('load_state')
        if (Array.isArray(state.pinned)) setPinned(state.pinned)
        if (state.theme === 'light' || state.theme === 'dark') setTheme(state.theme)
      } catch (error) {
        console.warn('load_state failed', error)
      } finally {
        loaded.current = true
        setReady(true)
      }
    })()
  }, [])

  const persist = useCallback(
    (next: PersistedState) => {
      if (!loaded.current) return
      void invoke('save_state', { state: next }).catch((error) => console.warn('save_state failed', error))
    },
    []
  )

  const updatePinned = useCallback(
    (next: string[]) => {
      setPinned(next)
      persist({ pinned: next, theme })
    },
    [persist, theme]
  )

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      persist({ pinned, theme: next })
      return next
    })
  }, [persist, pinned])

  const showApp = useCallback(async (app: MiniApp) => {
    setCatalogOpen(false)
    setTabs((current) =>
      current.some((tab) => tab.id === app.id) ? current : [...current, { id: app.id, name: app.name }]
    )
    setActiveId(app.id)
    await invoke('show_app', {
      label: `app-${app.id}`,
      url: app.url,
      bounds: viewportBounds()
    }).catch((error) => console.error('show_app failed', error))
  }, [])

  const goHome = useCallback(() => {
    setActiveId(null)
    setCatalogOpen(false)
    void invoke('hide_apps').catch((error) => console.warn('hide_apps failed', error))
  }, [])

  const activateTab = useCallback(
    (id: string) => {
      const app = appById(id)
      if (app) void showApp(app)
    },
    [showApp]
  )

  const closeTab = useCallback(
    (id: string) => {
      void invoke('close_app', { label: `app-${id}` }).catch((error) => console.warn('close_app failed', error))
      setTabs((current) => current.filter((tab) => tab.id !== id))
      if (activeId === id) {
        setActiveId(null)
        void invoke('hide_apps').catch(() => undefined)
      }
    },
    [activeId]
  )

  useEffect(() => {
    if (!activeId) return
    const onResize = () => {
      void invoke('layout_apps', { bounds: viewportBounds() }).catch((error) =>
        console.warn('layout_apps failed', error)
      )
    }
    window.addEventListener('resize', onResize)
    onResize()
    return () => window.removeEventListener('resize', onResize)
  }, [activeId])

  const pinnedApps = useMemo(
    () => pinned.map((id) => appById(id)).filter((app): app is MiniApp => Boolean(app)),
    [pinned]
  )

  const unpinnedCatalog = useMemo(() => CATALOG.filter((app) => !pinned.includes(app.id)), [pinned])

  return (
    <div className={`shell ${activeId ? 'has-app' : ''}`}>
      <header className="tabbar">
        <button className={`home ${activeId ? '' : 'active'}`} onClick={goHome} title="启动台">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="2" />
            <rect x="14" y="3" width="7" height="7" rx="2" />
            <rect x="3" y="14" width="7" height="7" rx="2" />
            <rect x="14" y="14" width="7" height="7" rx="2" />
          </svg>
        </button>

        <div className="tabs">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`tab ${activeId === tab.id ? 'active' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => activateTab(tab.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') activateTab(tab.id)
              }}>
              <span className="tab-title">{tab.name}</span>
              <button
                className="tab-close"
                title="关闭"
                onClick={(event) => {
                  event.stopPropagation()
                  closeTab(tab.id)
                }}>
                ×
              </button>
            </div>
          ))}
          <button className="new-tab" onClick={() => setCatalogOpen(true)} title="添加小程序">
            +
          </button>
        </div>

        <button className="theme" onClick={toggleTheme} title="切换主题">
          {theme === 'dark' ? '☾' : '☀'}
        </button>
      </header>

      {!activeId && (
        <main className="launchpad">
          <div className="launchpad-inner">
            <h1>MiniDock</h1>
            <p className="subtitle">Your AI web apps, one dock.</p>

            <section className="grid">
              {pinnedApps.map((app) => (
                <div key={app.id} className="tile">
                  <button className="tile-main" onClick={() => void showApp(app)} title={app.name}>
                    <AppIcon app={app} />
                    <span className="tile-name">{app.name}</span>
                  </button>
                  <button
                    className="tile-unpin"
                    title="从启动台移除"
                    onClick={() => updatePinned(pinned.filter((id) => id !== app.id))}>
                    ×
                  </button>
                </div>
              ))}

              <button className="tile add" onClick={() => setCatalogOpen(true)}>
                <span className="add-tile">+</span>
                <span className="tile-name">添加</span>
              </button>
            </section>

            {pinnedApps.length === 0 && (
              <div className="empty">
                <p>启动台还没有小程序</p>
                <span>从目录里挑几个常用的放进来，需要时再添加。</span>
              </div>
            )}

            <footer className="hint">每个小程序都有独立的 Cookie 存储，互不串号。</footer>
          </div>
        </main>
      )}

      {catalogOpen && (
        <div className="overlay" onClick={() => setCatalogOpen(false)}>
          <div className="catalog" onClick={(event) => event.stopPropagation()}>
            <div className="catalog-head">
              <h2>小程序目录</h2>
              <button className="close" onClick={() => setCatalogOpen(false)}>
                ×
              </button>
            </div>

            <h3>启动台</h3>
            <div className="catalog-grid">
              {pinnedApps.map((app) => (
                <div key={app.id} className="catalog-item">
                  <button className="catalog-open" onClick={() => void showApp(app)}>
                    <AppIcon app={app} size={36} />
                    <span>{app.name}</span>
                  </button>
                  <button className="pin" title="从启动台移除" onClick={() => updatePinned(pinned.filter((id) => id !== app.id))}>
                    ★
                  </button>
                </div>
              ))}
              {pinnedApps.length === 0 && <p className="catalog-empty">还没有固定的小程序</p>}
            </div>

            <h3>全部</h3>
            <div className="catalog-grid">
              {unpinnedCatalog.map((app) => (
                <div key={app.id} className="catalog-item">
                  <button className="catalog-open" onClick={() => void showApp(app)}>
                    <AppIcon app={app} size={36} />
                    <span>{app.name}</span>
                  </button>
                  <button className="pin" title="添加到启动台" onClick={() => updatePinned([...pinned, app.id])}>
                    ☆
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!ready && <div className="boot">MiniDock</div>}
    </div>
  )
}
