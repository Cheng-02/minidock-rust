import { useMemo, useState } from 'react'

import { CATALOG, type MiniApp } from '../catalog'
import { AppIcon } from './AppIcon'

interface Props {
  pinned: string[]
  onOpen: (app: MiniApp) => void
  onTogglePin: (app: MiniApp) => void
}

export function AppsPage({ pinned, onOpen, onTogglePin }: Props) {
  const [query, setQuery] = useState('')

  const apps = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? CATALOG.filter((app) => app.name.toLowerCase().includes(q) || app.id.toLowerCase().includes(q)) : CATALOG
  }, [query])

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
              </div>
            )
          })}
        </div>
        {apps.length === 0 && <div className="apps-empty">没有找到匹配的小程序</div>}
      </div>
    </div>
  )
}
