import { invoke } from '@tauri-apps/api/core'
import { useEffect, useState } from 'react'

import type { ActivityEntry, UserApp } from '../userApps'
import { permissionLabel } from './InstallDialog'

interface Props {
  app: UserApp
  onClose: () => void
  onChanged: (message: string) => void
  onUpdate: () => void
}

const ACTIVITY_LABELS: Record<string, string> = {
  install: '安装',
  update: '更新',
  rollback: '回滚',
  uninstall: '卸载',
  permissions: '权限变更',
  notification: '通知',
  denied: '拒绝调用'
}

function formatTime(value: number): string {
  return new Date(value * 1000).toLocaleString()
}

export function ManageDialog({ app, onClose, onChanged, onUpdate }: Props) {
  const [granted, setGranted] = useState<Set<string>>(new Set(app.granted))
  const [activity, setActivity] = useState<ActivityEntry[]>([])
  const [deleteData, setDeleteData] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void invoke<ActivityEntry[]>('list_activity', { id: app.id, limit: 30 })
      .then(setActivity)
      .catch((cause) => setError(cause instanceof Error ? cause.message : String(cause)))
  }, [app.id])

  const toggle = (permission: string, checked: boolean) => {
    setGranted((current) => {
      const next = new Set(current)
      if (checked) next.add(permission)
      else next.delete(permission)
      return next
    })
  }

  const savePermissions = async () => {
    setBusy(true)
    setError(null)
    try {
      await invoke<UserApp>('set_app_permissions', { id: app.id, granted: [...granted] })
      onChanged('权限已更新')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  const rollback = async () => {
    if (!window.confirm(`回滚 ${app.name} 到上一个版本？`)) return
    setBusy(true)
    setError(null)
    try {
      const next = await invoke<UserApp>('rollback_app', { id: app.id })
      onChanged(`已回滚到 v${next.version}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  const uninstall = async () => {
    const message = deleteData
      ? `卸载 ${app.name}，并删除它的本地数据和权限授权？`
      : `卸载 ${app.name}？本地数据会保留。`
    if (!window.confirm(message)) return
    setBusy(true)
    setError(null)
    try {
      await invoke('remove_app', { id: app.id, deleteData })
      onChanged(`${app.name} 已卸载`)
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal manage-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2>{app.name}</h2>
            <div className="modal-hint">
              {app.id}
              {app.version ? ` · v${app.version}` : ''} · {app.source === 'package' ? '本地安装包' : '自定义 URL'}
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        {app.source === 'package' && (
          <div className="modal-section">
            <div className="permission-title">版本</div>
            <div className="manage-actions">
              <button className="outline-button" onClick={onUpdate}>
                选择更新包
              </button>
              <button className="outline-button" disabled={!app.hasPrevious || busy} onClick={() => void rollback()}>
                回滚到上一版
              </button>
            </div>
          </div>
        )}

        {(app.permissions.length > 0 || app.optionalPermissions.length > 0) && (
          <div className="modal-section">
            <div className="permission-title">权限</div>
            {app.permissions.map((permission) => (
              <label key={permission} className="permission-row">
                <input type="checkbox" checked readOnly />
                <span>{permissionLabel(permission)}</span>
                <code>{permission}</code>
              </label>
            ))}
            {app.optionalPermissions.map((permission) => (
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
            <button className="outline-button" disabled={busy} onClick={() => void savePermissions()}>
              保存权限
            </button>
          </div>
        )}

        <div className="modal-section">
          <div className="permission-title">活动日志</div>
          <div className="activity-list">
            {activity.length === 0 && <p className="modal-hint">还没有记录</p>}
            {activity.map((entry, index) => (
              <div key={`${entry.at}-${index}`} className="activity-row">
                <span className="activity-kind">{ACTIVITY_LABELS[entry.kind] ?? entry.kind}</span>
                <span className="activity-detail">{entry.detail}</span>
                <span className="activity-time">{formatTime(entry.at)}</span>
              </div>
            ))}
          </div>
        </div>

        {error && <div className="modal-error">{error}</div>}

        <div className="modal-actions manage-footer">
          <label className="delete-data">
            <input type="checkbox" checked={deleteData} onChange={(event) => setDeleteData(event.target.checked)} />
            同时删除本地数据
          </label>
          <div className="manage-footer-actions">
            <button className="outline-button danger" disabled={busy} onClick={() => void uninstall()}>
              卸载
            </button>
            <button className="outline-button" onClick={onClose}>
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
