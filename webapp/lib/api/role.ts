import { api } from "."
import { isAxiosError } from "axios"

export enum RoleName{
  Admin = 0,
  Manager = 1,
  Cashier = 2,
  Technicians = 3,
  None = 4
}

type RawRolePermissionItem = {
  code: string
  name: string
  groupName?: string
  group_name?: string
  description?: string | null
  assigned: boolean
}

type RawRolePermissionResponse = {
  is_success?: boolean
  role: RoleName | string
  permissions: RawRolePermissionItem[]
  error_message?: string
}

type RawUpdateRolePermissionsResponse = {
  is_success?: boolean
  message?: string
  data?: {
    role: RoleName | string
    permissions: string[]
  }
  error_message?: string
}

export interface RolePermissionItem {
  code: string
  name: string
  groupName: string
  description?: string | null
  assigned: boolean
}

export interface RolePermissionResponse {
  is_success: boolean
  role: RoleName | string
  permissions: RolePermissionItem[]
  error_message?: string
}

export interface UpdateRolePermissionsResponse {
  is_success: boolean
  message?: string
  data?: {
    role: RoleName | string
    permissions: string[]
  }
  error_message?: string
}

const buildError = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) {
    const apiMessage = (error.response?.data as any)?.errorMessage || (error.response?.data as any)?.error_message
    return new Error(apiMessage || error.message || fallback)
  }

  if (error instanceof Error) return error

  return new Error(fallback)
}

const normalizeAssigned = (value: unknown): boolean => {
  if (typeof value === "boolean") return value
  if (typeof value === "number") return value === 1
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase()
    if (normalized === "1" || normalized === "true" || normalized === "yes") return true
    if (normalized === "0" || normalized === "false" || normalized === "no") return false
  }

  return false
}

const normalizePermissions = (data: RawRolePermissionResponse): RolePermissionResponse => {
  return {
    is_success: data.is_success ?? false,
    role: data.role,
    error_message: data.error_message,
    permissions:
      data.permissions?.map((perm) => ({
        code: perm.code,
        name: perm.name,
        groupName: perm.groupName || perm.group_name || "Khác",
        description: perm.description ?? null,
        assigned: normalizeAssigned(perm.assigned),
      })) ?? [],
  }
}

export const getRolePermissions = async (role: RoleName): Promise<RolePermissionResponse> => {
  try {
    const response = await api.get(`/roles/${role}/permissions`)
    const data = normalizePermissions(response.data as RawRolePermissionResponse)

    if (!data.is_success) {
      throw new Error(data.error_message || "Không thể tải danh sách quyền của role")
    }

    return data
  } catch (error) {
    throw buildError(error, "Không thể tải danh sách quyền của role")
  }
}

export const updateRolePermissions = async (
  role: RoleName,
  permissionCodes: string[],
): Promise<UpdateRolePermissionsResponse> => {
  try {
    const response = await api.put(`/roles/${role}/permissions`, { permissionCodes })
    const rawData = response.data as RawUpdateRolePermissionsResponse

    const data: UpdateRolePermissionsResponse = {
      is_success: rawData.is_success ?? false,
      message: rawData.message,
      data: rawData.data,
      error_message: rawData.error_message,
    }

    if (!data.is_success) {
      throw new Error(data.error_message || "Cập nhật quyền thất bại")
    }

    return data
  } catch (error) {
    throw buildError(error, "Cập nhật quyền thất bại")
  }
}
