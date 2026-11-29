import { getCurrentWindow } from '@tauri-apps/api/window'

const appWindow = getCurrentWindow()

export function WindowControls() {
  return (
    <div className="window-controls">
      <button
        className="window-control"
        title="最小化"
        onClick={() => void appWindow.minimize()}>
        <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
          <path d="M2 6h8" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      </button>
      <button
        className="window-control"
        title="最大化"
        onClick={() => void appWindow.toggleMaximize()}>
        <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" fill="none" stroke="currentColor">
          <rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1" strokeWidth="1.1" />
        </svg>
      </button>
      <button
        className="window-control close"
        title="关闭"
        onClick={() => void appWindow.close()}>
        <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" stroke="currentColor" strokeWidth="1.1">
          <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
        </svg>
      </button>
    </div>
  )
}
