import { getVersion } from '@tauri-apps/api/app'
import { type ReactNode, useEffect, useRef, useState } from 'react'

import logo from '../assets/logo.png'
import { WindowControls } from './WindowControls'
import { ACCENTS, ZOOM_LEVELS, type ThemeMode, type UiSettings } from '../settings'

type SectionKey = 'general' | 'appearance' | 'notifications' | 'data' | 'about'

interface Paths {
  dataDir: string
  logsDir: string
}

interface Props {
  settings: UiSettings
  paths: Paths | null
  onChange: (settings: UiSettings) => void
  onBack: () => void
  onOpenPath: (path: string) => void
  onOpenUrl: (url: string) => void
}

const SECTIONS: { key: SectionKey; title: string; group?: string }[] = [
  { key: 'general', title: '通用', group: '个人' },
  { key: 'appearance', title: '外观', group: '个人' },
  { key: 'notifications', title: '通知', group: '个人' },
  { key: 'data', title: '数据', group: '个人' },
  { key: 'about', title: '关于我们', group: '系统' }
]

const THEMES: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '系统' }
]

function ChevronDown() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

function Select<T extends string | number>({
  value,
  options,
  onChange,
  width = 150
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  width?: number
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [menuRect, setMenuRect] = useState<{ top: number; left: number; width: number } | null>(null)
  const current = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const openMenu = () => {
    if (open) {
      setOpen(false)
      return
    }
    const rect = trigger.current?.getBoundingClientRect()
    if (rect) setMenuRect({ top: rect.bottom + 4, left: rect.right - width, width })
    setOpen(true)
  }

  return (
    <div className="select-root" ref={root} style={{ width }}>
      <button ref={trigger} type="button" className="select-trigger" onClick={openMenu}>
        <span>{current?.label}</span>
        <ChevronDown />
      </button>
      {open && menuRect && (
        <div
          className="select-menu"
          role="listbox"
          style={{ top: menuRect.top, left: menuRect.left, width: menuRect.width }}>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              className={`select-option ${option.value === value ? 'active' : ''}`}
              onClick={() => {
                onChange(option.value)
                setOpen(false)
              }}>
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Group({ children }: { children: ReactNode }) {
  return <div className="setting-group">{children}</div>
}

function Row({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="setting-row">
      <div className="setting-row-title">{title}</div>
      {children}
    </div>
  )
}

function Divider() {
  return <div className="setting-divider" />
}

export function SettingsPage({ settings, paths, onChange, onBack, onOpenPath, onOpenUrl }: Props) {
  const [section, setSection] = useState<SectionKey>('general')
  const [version, setVersion] = useState('0.3.0')

  useEffect(() => {
    void getVersion()
      .then(setVersion)
      .catch(() => undefined)
  }, [])

  return (
    <div className="settings-page">
      <div className="settings-topbar" data-tauri-drag-region>
        <button className="back-button" onClick={onBack}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M19 12H5" />
            <path d="M11 18l-6-6 6-6" />
          </svg>
          返回
        </button>
        <WindowControls />
      </div>

      <div className="settings-body">
        <aside className="settings-menu">
          <div className="settings-menu-head">
            <span>设置</span>
          </div>
          {SECTIONS.map((item, index) => (
            <div key={item.key}>
              {item.group && (index === 0 || SECTIONS[index - 1].group !== item.group) && (
                <div className="settings-group-label">{item.group}</div>
              )}
              <button
                className={`settings-menu-item ${section === item.key ? 'active' : ''}`}
                onClick={() => setSection(item.key)}>
                {item.title}
              </button>
            </div>
          ))}
        </aside>

        <div className="settings-content">
          {section === 'general' && (
            <>
              <Group>
                <Row title="关闭时最小化到托盘">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.closeToTray}
                    className={`switch ${settings.closeToTray ? 'on' : ''}`}
                    onClick={() => onChange({ ...settings, closeToTray: !settings.closeToTray })}>
                    <span />
                  </button>
                </Row>
                <Divider />
                <Row title="启动页">
                  <Select
                    value={settings.startup}
                    options={[
                      { value: 'launchpad', label: '启动台' },
                      { value: 'apps', label: '小程序' }
                    ]}
                    onChange={(value) => onChange({ ...settings, startup: value })}
                  />
                </Row>
              </Group>
              <p className="settings-hint">开机启动、代理等通用选项会在后续版本接入。</p>
            </>
          )}

          {section === 'appearance' && (
            <>
              <Group>
                <Row title="主题">
                  <div className="segmented">
                    {THEMES.map((theme) => (
                      <button
                        key={theme.value}
                        className={settings.theme === theme.value ? 'active' : ''}
                        onClick={() => onChange({ ...settings, theme: theme.value })}>
                        {theme.label}
                      </button>
                    ))}
                  </div>
                </Row>
                <Divider />
                <Row title="主题颜色">
                  <div className="swatches">
                    {ACCENTS.map((accent) => (
                      <button
                        key={accent.value}
                        className={`swatch ${settings.accent === accent.value ? 'active' : ''}`}
                        style={{ background: accent.value }}
                        title={accent.name}
                        onClick={() => onChange({ ...settings, accent: accent.value })}
                      />
                    ))}
                  </div>
                </Row>
                <Divider />
                <Row title="缩放">
                  <Select
                    value={settings.zoom}
                    options={ZOOM_LEVELS.map((level) => ({ value: level, label: `${Math.round(level * 100)}%` }))}
                    onChange={(value) => onChange({ ...settings, zoom: value })}
                  />
                </Row>
              </Group>
            </>
          )}

          {section === 'notifications' && (
            <>
              <Group>
                <Row title="小程序系统通知">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.miniAppNotifications}
                    className={`switch ${settings.miniAppNotifications ? 'on' : ''}`}
                    onClick={() =>
                      onChange({ ...settings, miniAppNotifications: !settings.miniAppNotifications })
                    }>
                    <span />
                  </button>
                </Row>
              </Group>
              <p className="settings-hint">允许已安装的小程序通过 cherry.notification.show 发送系统通知，安装/更新完成时也会提示。</p>
            </>
          )}

          {section === 'data' && (
            <>
              <Group>
                <Row title="应用数据">
                  <div className="path-row">
                    <span className="path-text">{paths?.dataDir ?? '加载中…'}</span>
                    <button className="outline-button" onClick={() => paths && onOpenPath(paths.dataDir)}>
                      打开目录
                    </button>
                  </div>
                </Row>
                <Divider />
                <Row title="应用日志">
                  <div className="path-row">
                    <span className="path-text">{paths?.logsDir ?? '加载中…'}</span>
                    <button className="outline-button" onClick={() => paths && onOpenPath(paths.logsDir)}>
                      打开日志
                    </button>
                  </div>
                </Row>
              </Group>
              <p className="settings-hint">每个小程序的 Cookie 保存在独立的 WebView2 profile 中，不会写进这个目录。</p>
            </>
          )}

          {section === 'about' && (
            <Group>
              <div className="about-head">
                <img className="about-logo" src={logo} alt="" />
                <div>
                  <div className="about-title">MiniDock Rust</div>
                  <div className="about-desc">基于 Tauri 2 + WebView2 的网页小程序坞</div>
                  <div className="about-version">v{version}</div>
                </div>
              </div>
              <Divider />
              <Row title="项目仓库">
                <button className="outline-button" onClick={() => onOpenUrl('https://github.com/Cheng-02/minidock-rust')}>
                  查看
                </button>
              </Row>
              <Divider />
              <Row title="Electron 版">
                <button
                  className="outline-button"
                  onClick={() => onOpenUrl('https://github.com/Cheng-02/cherry-studio-mini-app')}>
                  查看
                </button>
              </Row>
              <Divider />
              <Row title="上游项目">
                <button className="outline-button" onClick={() => onOpenUrl('https://github.com/CherryHQ/cherry-studio')}>
                  查看
                </button>
              </Row>
            </Group>
          )}
        </div>
      </div>
    </div>
  )
}
