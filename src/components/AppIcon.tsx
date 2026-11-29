import { useEffect, useState } from 'react'

import type { MiniApp } from '../catalog'

export function initial(name: string): string {
  return Array.from(name.trim())[0]?.toUpperCase() ?? '?'
}

export function AppIcon({ app, size = 56 }: { app: MiniApp; size?: number }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [app.id, app.icon])

  return (
    <span
      className="app-icon"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        background: failed || !app.icon ? app.color : undefined,
        color: '#fff',
        fontSize: Math.round(size * 0.4)
      }}>
      {failed || !app.icon ? (
        initial(app.name)
      ) : (
        <>
          <img className="icon-dark" src={app.icon} alt="" onError={() => setFailed(true)} />
          {app.iconLight && (
            <img className="icon-light" src={app.iconLight} alt="" onError={() => setFailed(true)} />
          )}
        </>
      )}
    </span>
  )
}
