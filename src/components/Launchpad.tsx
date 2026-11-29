import type { MiniApp } from '../catalog'
import { AppIcon } from './AppIcon'

interface Props {
  apps: MiniApp[]
  onOpen: (app: MiniApp) => void
  onUnpin: (app: MiniApp) => void
  onAdd: () => void
}

export function Launchpad({ apps, onOpen, onUnpin, onAdd }: Props) {
  return (
    <div className="launchpad">
      <div className="launchpad-inner">
        <h2 className="section-title">小程序</h2>

        {apps.length > 0 ? (
          <div className="icon-grid">
            {apps.map((app) => (
              <div key={app.id} className="icon-tile">
                <button className="icon-tile-main" title={app.name} onClick={() => onOpen(app)}>
                  <AppIcon app={app} size={56} />
                  <span className="icon-name">{app.name}</span>
                </button>
                <button className="icon-unpin" title="从启动台移除" onClick={() => onUnpin(app)}>
                  ×
                </button>
              </div>
            ))}
            <button className="icon-tile add-tile" onClick={onAdd}>
              <span className="add-square">+</span>
              <span className="icon-name">添加</span>
            </button>
          </div>
        ) : (
          <div className="launchpad-empty">
            <p>启动台还没有小程序</p>
            <span>把常用的小程序添加到启动台，需要时再从小程序页添加。</span>
            <button className="primary-button" onClick={onAdd}>
              + 添加
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
