import { useState } from 'react'

import { allApps, type MiniApp } from '../catalog'
import { AppIcon } from './AppIcon'

interface Props {
  pinned: string[]
  onOpen: (app: MiniApp) => void
  onTogglePin: (app: MiniApp) => void
  onAddUrl: () => void
  onInstall: () => void
  onManage: (app: MiniApp) => void
}

export function AppsPage({ pinned, onOpen, onTogglePin, onAddUrl, onInstall, onManage }: Props) {
  const [query, setQuery] = useState('')
  const [addMenu, setAddMenu] = useState(false)

  const q = query.trim().toLowerCase()
  const apps = q
    ? allApps().filter((app) => app.name.toLowerCase().includes(q) || app.id.toLowerCase().includes(q))
    : allApps()

  return (
    <div className="apps-page">
      <div className="apps-toolbar">
        <input
          className="search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索"
          spellCheck={false}
        />
        <div className="apps-tools">
          <button className="apps-tool" title="添加小程序" onClick={() => setAddMenu((value) => !value)}>
            +
          </button>
          {addMenu && (
            <div className="apps-add-menu">
              <button
                onClick={() => {
                  setAddMenu(false)
                  onAddUrl()
                }}>
                添加自定义 URL
              </button>
              <button
                onClick={() => {
                  setAddMenu(false)
                  onInstall()
                }}>
                安装本地包
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="apps-scroll">
        <div className="icon-grid apps-grid">
          {apps.map((app) => {
            const isPinned = pinned.includes(app.id)
            return (
              <div key={app.id} className="icon-tile">
                <button className="icon-tile-main" title={app.name} onClick={() => onOpen(app)}>
                  <AppIcon app={app} size={56} />
                  <span className="icon-name">{app.name}</span>
                </button>
                <button
                  className={`icon-pin ${isPinned ? 'pinned' : ''}`}
                  title={isPinned ? '从启动台移除' : '添加到启动台'}
                  onClick={() => onTogglePin(app)}>
                  {isPinned ? '★' : '☆'}
                </button>
                {app.source && app.source !== 'builtin' && (
                  <button className="icon-manage" title="管理小程序" onClick={() => onManage(app)}>
                    ⋯
                  </button>
                )}
              </div>
            )
          })}
        </div>
        {apps.length === 0 && <div className="apps-empty">没有找到匹配的小程序</div>}
      </div>
    </div>
  )
}
