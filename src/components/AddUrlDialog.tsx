import { invoke } from '@tauri-apps/api/core'
import { useState } from 'react'

import type { UserApp } from '../userApps'

export function AddUrlDialog({ onClose, onDone }: { onClose: () => void; onDone: (message: string) => void }) {
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const add = async () => {
    setBusy(true)
    setError(null)
    try {
      const app = await invoke<UserApp>('add_url_app', { name, url })
      onDone(`${app.name} 已添加`)
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h2>添加自定义 URL</h2>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body">
          <label className="field">
            <span>名称</span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="例如：我的工作台" />
          </label>
          <label className="field">
            <span>网址</span>
            <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com" spellCheck={false} />
          </label>
          <p className="modal-hint">网页以自己的登录态运行，Cookie 与其他小程序的 WebView2 profile 隔离。</p>
        </div>
        {error && <div className="modal-error">{error}</div>}
        <div className="modal-actions">
          <button className="outline-button" onClick={onClose}>
            取消
          </button>
          <button className="primary-button" disabled={busy || !name.trim() || !url.trim()} onClick={() => void add()}>
            {busy ? '添加中…' : '添加'}
          </button>
        </div>
      </div>
    </div>
  )
}
