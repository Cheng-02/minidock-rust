import { invoke } from '@tauri-apps/api/core'
import { open } from '@tauri-apps/plugin-dialog'
import { useState } from 'react'

import type { PackagePreview, UserApp } from '../userApps'

const PERMISSION_LABELS: Record<string, string> = {
  'storage.get': '读取本地存储',
  'storage.set': '写入本地存储',
  'storage.delete': '删除本地存储',
  'storage.keys': '列出本地存储',
  'storage.usage': '查看存储用量',
  'file.save': '保存文件',
  'file.load': '读取文件',
  'file.list': '列出文件',
  'file.delete': '删除文件',
  'file.export': '导出文件',
  'notification.show': '发送系统通知',
  'clipboard.read': '读取剪贴板',
  'clipboard.write': '写入剪贴板',
  'network.fetch': '发起网络请求'
}

export function permissionLabel(permission: string): string {
  return PERMISSION_LABELS[permission] ?? permission
}

interface Props {
  existing?: UserApp
  onClose: () => void
  onDone: (message: string) => void
}

export function InstallDialog({ existing, onClose, onDone }: Props) {
  const [mode, setMode] = useState<'url' | 'package'>(existing ? 'package' : 'url')
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [path, setPath] = useState<string | null>(null)
  const [preview, setPreview] = useState<PackagePreview | null>(null)
  const [granted, setGranted] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const required = preview?.permissions ?? []
  const optional = preview?.optionalPermissions ?? []
  const canInstall = !!preview && required.every((permission) => granted.has(permission)) && !busy
  const title = existing ? `更新 ${existing.name}` : '添加小程序'

  const choosePackage = async () => {
    setError(null)
    const selected = await open({
      multiple: false,
      directory: false,
      filters: [{ name: 'MiniApp package', extensions: ['miniapp', 'zip'] }]
    })
    if (typeof selected !== 'string') return
    try {
      const next = await invoke<PackagePreview>('inspect_package', { path: selected })
      if (existing && next.id !== existing.id) {
        throw new Error(`这个包是 ${next.id}，不是正在更新的 ${existing.id}`)
      }
      setPath(selected)
      setPreview(next)
      const defaults = new Set<string>([
        ...next.permissions,
        ...next.optionalPermissions.filter((permission) => existing?.granted.includes(permission))
      ])
      setGranted(defaults)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    }
  }

  const install = async () => {
    if (!path || !preview) return
    setBusy(true)
    setError(null)
    try {
      const app = await invoke<UserApp>('install_package', { path, granted: [...granted] })
      onDone(`${app.name} v${app.version} ${preview.isUpdate ? '已更新' : '已安装'}`)
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  const addUrl = async () => {
    setBusy(true)
    setError(null)
    try {
      const app = await invoke<UserApp>('add_url_app', { name, url })
      onDone(`${app.name} 已添加到小程序`)
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  const toggle = (permission: string, checked: boolean) => {
    setGranted((current) => {
      const next = new Set(current)
      if (checked) next.add(permission)
      else next.delete(permission)
      return next
    })
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        {!existing && (
          <div className="segmented modal-tabs">
            <button className={mode === 'url' ? 'active' : ''} onClick={() => setMode('url')}>
              自定义 URL
            </button>
            <button className={mode === 'package' ? 'active' : ''} onClick={() => setMode('package')}>
              本地安装包
            </button>
          </div>
        )}

        {mode === 'url' && !existing && (
          <div className="modal-body">
            <label className="field">
              <span>名称</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="例如：我的工作台" />
            </label>
            <label className="field">
              <span>网址</span>
              <input
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://example.com"
                spellCheck={false}
              />
            </label>
            <p className="modal-hint">网页会以自己的登录态运行，Cookie 与小程序的 WebView2 profile 隔离。</p>
          </div>
        )}

        {mode === 'package' && (
          <div className="modal-body">
            <button className="outline-button pick-button" onClick={() => void choosePackage()}>
              {path ? '重新选择安装包' : '选择 .miniapp / .zip 安装包'}
            </button>
            {path && <p className="modal-hint path-line">{path}</p>}

            {preview && (
              <div className="consent">
                <div className="consent-head">
                  <div>
                    <strong>{preview.name}</strong>
                    <div className="modal-hint">
                      {preview.id} · v{preview.version}
                      {preview.isUpdate && preview.currentVersion ? `（当前 v${preview.currentVersion}）` : ''}
                    </div>
                  </div>
                </div>

                {preview.isUpdate && preview.addedPermissions.length > 0 && (
                  <div className="permission-warning">
                    这个更新新增了 {preview.addedPermissions.length} 项权限，需要你确认。
                  </div>
                )}

                {required.length > 0 && (
                  <>
                    <div className="permission-title">必需权限</div>
                    {required.map((permission) => (
                      <label key={permission} className="permission-row">
                        <input type="checkbox" checked readOnly />
                        <span>{permissionLabel(permission)}</span>
                        <code>{permission}</code>
                      </label>
                    ))}
                  </>
                )}

                {optional.length > 0 && (
                  <>
                    <div className="permission-title">可选权限</div>
                    {optional.map((permission) => (
                      <label key={permission} className="permission-row">
                        <input
                          type="checkbox"
                          checked={granted.has(permission)}
                          onChange={(event) => toggle(permission, event.target.checked)}
                        />
                        <span>{permissionLabel(permission)}</span>
                        <code>{permission}</code>
                      </label>
                    ))}
                  </>
                )}

                {required.length === 0 && optional.length === 0 && (
                  <p className="modal-hint">这个包没有声明任何权限。</p>
                )}
              </div>
            )}
          </div>
        )}

        {error && <div className="modal-error">{error}</div>}

        <div className="modal-actions">
          <button className="outline-button" onClick={onClose}>
            取消
          </button>
          {mode === 'package' || existing ? (
            <button className="primary-button" disabled={!canInstall} onClick={() => void install()}>
              {busy ? '处理中…' : preview?.isUpdate ? '更新' : '安装'}
            </button>
          ) : (
            <button
              className="primary-button"
              disabled={busy || !name.trim() || !url.trim()}
              onClick={() => void addUrl()}>
              {busy ? '添加中…' : '添加'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
