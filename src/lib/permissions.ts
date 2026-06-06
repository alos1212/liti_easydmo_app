import type { AuthenticatedUser } from '@/services/auth/types'

type PermissionAwareUser =
  | Pick<AuthenticatedUser, 'permissions' | 'roles'>
  | null
  | undefined

export function hasPermission(user: PermissionAwareUser, permission: string) {
  if (!user) {
    return false
  }

  return user.permissions.includes(permission)
}

export function hasAnyPermission(
  user: PermissionAwareUser,
  permissions: readonly string[],
) {
  return permissions.some((permission) => hasPermission(user, permission))
}
