import type {
  AuthenticatedDmo,
  GeographyReference,
  AuthenticatedUser,
} from '@/services/auth/types'

export type AccessPermission = {
  id: number
  name: string
  description: string | null
}

export type AccessRole = {
  id: number
  name: string
  description: string | null
  permissions: AccessPermission[]
}

export type CreateRolePayload = {
  name: string
  description?: string
  permissions?: string[]
}

export type SyncRolePermissionsPayload = {
  permissions: string[]
}

export type RoleListResponse = {
  data: AccessRole[]
}

export type PermissionListResponse = {
  data: AccessPermission[]
}

export type CreateRoleResponse = {
  message: string
  data: AccessRole
}

export type SyncRolePermissionsResponse = {
  message: string
  data: {
    role: string
    permissions: string[]
  }
}

export type DmoRecord = AuthenticatedDmo

export type ManagedUser = AuthenticatedUser

export type LocationOption = GeographyReference & {
  continent?: number | null
  country?: number | null
  state?: number | null
  iso_code?: string | null
  code?: string | null
}

export type CreateDmoPayload = {
  name: string
  entity_type: string
  continent_id?: number | null
  country_id?: number | null
  state_id?: number | null
  city_id?: number | null
  contact_email?: string
  contact_phone?: string
  website?: string
  primary_color: string
  secondary_color: string
  title_color: string
  description?: string
  logo?: File | null
  icon?: File | null
  remove_logo?: boolean
  remove_icon?: boolean
}

export type UpdateDmoPayload = CreateDmoPayload

export type DmoListResponse = {
  data: DmoRecord[]
}

export type DmoMutationResponse = {
  message: string
  data: DmoRecord
}

export type DmoDetailResponse = {
  data: DmoRecord
}

export type LocationCatalogResponse = {
  data: LocationOption[]
}

export type CreateAdminUserPayload = {
  name: string
  username: string
  email: string
  password: string
  password_confirmation: string
  roles: string[]
  dmo_id: number | null
}

export type UpdateAdminUserPayload = {
  name: string
  username: string
  email: string
  password?: string
  password_confirmation?: string
  roles: string[]
  dmo_id: number | null
}

export type AdminUserListResponse = {
  data: ManagedUser[]
}

export type AdminUserMutationResponse = {
  message: string
  data: ManagedUser
}
