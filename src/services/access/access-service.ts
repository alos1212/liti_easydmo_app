import { apiRequest } from '@/services/http/api-client'
import type {
  AdminUserListResponse,
  AdminUserMutationResponse,
  CreateAdminUserPayload,
  CreateDmoPayload,
  CreateRolePayload,
  CreateRoleResponse,
  DmoDetailResponse,
  DmoListResponse,
  DmoMutationResponse,
  LocationCatalogResponse,
  PermissionListResponse,
  RoleListResponse,
  SyncRolePermissionsPayload,
  SyncRolePermissionsResponse,
  UpdateAdminUserPayload,
  UpdateDmoPayload,
} from '@/services/access/types'

async function listRoles() {
  const response = await apiRequest<RoleListResponse>('/roles')

  return response.data
}

async function listPermissions() {
  const response = await apiRequest<PermissionListResponse>('/permissions')

  return response.data
}

async function createRole(payload: CreateRolePayload) {
  const response = await apiRequest<CreateRoleResponse>('/roles', {
    method: 'POST',
    body: payload,
  })

  return response.data
}

async function syncRolePermissions(roleId: number, payload: SyncRolePermissionsPayload) {
  const response = await apiRequest<SyncRolePermissionsResponse>(`/roles/${roleId}/permissions`, {
    method: 'PUT',
    body: payload,
  })

  return response.data
}

async function listDmos() {
  const response = await apiRequest<DmoListResponse>('/dmos')

  return response.data
}

async function getDmo(dmoId: number) {
  const response = await apiRequest<DmoDetailResponse>(`/dmos/${dmoId}`)

  return response.data
}

async function createDmo(payload: CreateDmoPayload) {
  const response = await apiRequest<DmoMutationResponse>('/dmos', {
    method: 'POST',
    body: buildDmoFormData(payload),
  })

  return response.data
}

async function updateDmo(dmoId: number, payload: UpdateDmoPayload) {
  const formData = buildDmoFormData(payload)
  formData.set('_method', 'PUT')

  const response = await apiRequest<DmoMutationResponse>(`/dmos/${dmoId}`, {
    method: 'POST',
    body: formData,
  })

  return response.data
}

async function listAdminUsers() {
  const response = await apiRequest<AdminUserListResponse>('/admin-users')

  return response.data
}

async function createAdminUser(payload: CreateAdminUserPayload) {
  const response = await apiRequest<AdminUserMutationResponse>('/admin-users', {
    method: 'POST',
    body: payload,
  })

  return response.data
}

async function updateAdminUser(userId: number, payload: UpdateAdminUserPayload) {
  const response = await apiRequest<AdminUserMutationResponse>(`/admin-users/${userId}`, {
    method: 'PUT',
    body: payload,
  })

  return response.data
}

async function listContinents() {
  const response = await apiRequest<LocationCatalogResponse>('/location-catalog/continents')

  return response.data
}

async function listCountries(continentId?: number) {
  const suffix = continentId ? `?continent_id=${encodeURIComponent(String(continentId))}` : ''
  const response = await apiRequest<LocationCatalogResponse>(`/location-catalog/countries${suffix}`)

  return response.data
}

async function listStates(countryId?: number) {
  const suffix = countryId ? `?country_id=${encodeURIComponent(String(countryId))}` : ''
  const response = await apiRequest<LocationCatalogResponse>(`/location-catalog/states${suffix}`)

  return response.data
}

async function listCities(stateId?: number) {
  const suffix = stateId ? `?state_id=${encodeURIComponent(String(stateId))}` : ''
  const response = await apiRequest<LocationCatalogResponse>(`/location-catalog/cities${suffix}`)

  return response.data
}

export const accessService = {
  listRoles,
  listPermissions,
  createRole,
  syncRolePermissions,
  listDmos,
  getDmo,
  createDmo,
  updateDmo,
  listAdminUsers,
  createAdminUser,
  updateAdminUser,
  listContinents,
  listCountries,
  listStates,
  listCities,
}

function buildDmoFormData(payload: CreateDmoPayload | UpdateDmoPayload) {
  const formData = new FormData()

  formData.set('name', payload.name)
  formData.set('entity_type', payload.entity_type)
  formData.set('primary_color', payload.primary_color)
  formData.set('secondary_color', payload.secondary_color)
  formData.set('title_color', payload.title_color)

  appendOptionalNumber(formData, 'continent_id', payload.continent_id)
  appendOptionalNumber(formData, 'country_id', payload.country_id)
  appendOptionalNumber(formData, 'state_id', payload.state_id)
  appendOptionalNumber(formData, 'city_id', payload.city_id)
  appendOptional(formData, 'contact_email', payload.contact_email)
  appendOptional(formData, 'contact_phone', payload.contact_phone)
  appendOptional(formData, 'website', payload.website)
  appendOptional(formData, 'description', payload.description)

  if (payload.logo) {
    formData.set('logo', payload.logo)
  }

  if (payload.icon) {
    formData.set('icon', payload.icon)
  }

  if (payload.remove_logo) {
    formData.set('remove_logo', '1')
  }

  if (payload.remove_icon) {
    formData.set('remove_icon', '1')
  }

  return formData
}

function appendOptional(formData: FormData, key: string, value: string | undefined) {
  if (value === undefined) {
    return
  }

  formData.set(key, value)
}

function appendOptionalNumber(formData: FormData, key: string, value: number | null | undefined) {
  if (value === undefined || value === null) {
    return
  }

  formData.set(key, String(value))
}
