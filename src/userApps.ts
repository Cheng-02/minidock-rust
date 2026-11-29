export interface UserApp {
  id: string
  name: string
  source: 'url' | 'package'
  url?: string | null
  version?: string | null
  entryUrl?: string | null
  iconUrl?: string | null
  permissions: string[]
  optionalPermissions: string[]
  granted: string[]
  hasPrevious: boolean
  updateUrl?: string | null
  installedAt: number
}

export interface PackagePreview {
  id: string
  name: string
  version: string
  entry: string
  permissions: string[]
  optionalPermissions: string[]
  isUpdate: boolean
  currentVersion?: string | null
  addedPermissions: string[]
  iconPath?: string | null
}

export interface ActivityEntry {
  appId: string
  kind: string
  detail: string
  at: number
}
