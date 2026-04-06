// Utility functions cho authentication

import type { AuthTokenPayload, AuthUser } from "./types"

/**
 * Decode JWT token payload (không verify signature)
 */
export function decodeToken(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split(".")
    if (parts.length !== 3) return null

    const payload = parts[1]
    const decoded = atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    return JSON.parse(decoded) as AuthTokenPayload
  } catch {
    return null
  }
}

/**
 * Kiểm tra token đã hết hạn chưa
 */
export function isTokenExpired(token: string): boolean {
  const payload = decodeToken(token)
  if (!payload) return true

  // exp là Unix timestamp (seconds)
  // Thêm buffer 60s để tránh lệch giờ
  const now = Math.floor(Date.now() / 1000)
  return payload.exp <= now + 60
}

/**
 * Lấy thời gian còn lại của token (milliseconds)
 */
export function getTokenRemainingTime(token: string): number {
  const payload = decodeToken(token)
  if (!payload) return 0

  const now = Math.floor(Date.now() / 1000)
  const remaining = (payload.exp - now) * 1000
  return Math.max(0, remaining)
}

/**
 * Parse user từ token payload
 */
export function parseUserFromToken(token: string): AuthUser | null {
  const payload = decodeToken(token)
  if (!payload) return null

  // BranchId có thể là string hoặc array (nhiều chi nhánh)
  const branchIds = Array.isArray(payload.BranchId) ? payload.BranchId : payload.BranchId ? [payload.BranchId] : []
  const userId =
    payload.id ||
    payload.nameidentifier ||
    payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ||
    ""
  const fullName =
    payload.name ||
    payload.unique_name ||
    payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] ||
    ""
  const email =
    payload.email ||
    payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"] ||
    ""
  const role =
    payload.role ||
    payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
    "None"

  return {
    id: userId,
    code: payload.code || "",
    name: fullName,
    email,
    positionId: Number.parseInt(payload.PositionId) || 0,
    role,
    branchIds,
  }
}

export function mergeAuthUser(baseUser: AuthUser | null, incomingUser: Partial<AuthUser> | null): AuthUser | null {
  if (!baseUser && !incomingUser) return null

  const merged = {
    ...(baseUser || {}),
    ...(incomingUser || {}),
  } as AuthUser

  if (!merged.branchIds) {
    merged.branchIds = []
  }

  return merged
}

// Storage keys
export const AUTH_STORAGE_KEYS = {
  TOKEN: "auth_token",
  USER: "auth_user",
  REFRESH_TOKEN: "refreshToken",
  ACCOUNT_ID: "accountId",
  // Legacy keys để cleanup
  LEGACY_ACCESS_TOKEN: "accessToken",
} as const

/**
 * Lưu auth data vào localStorage
 */
export function saveAuthData(token: string, user: AuthUser, refreshToken?: string, accountId?: string): void {
  if (typeof window === "undefined") return

  localStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, token)
  localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(user))

  if (refreshToken) {
    localStorage.setItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN, refreshToken)
  }

  if (accountId) {
    localStorage.setItem(AUTH_STORAGE_KEYS.ACCOUNT_ID, accountId)
  }

  // Sync với legacy keys cho api interceptor
  localStorage.setItem(AUTH_STORAGE_KEYS.LEGACY_ACCESS_TOKEN, token)
}

/**
 * Lấy auth data từ localStorage
 */
export function getStoredAuthData(): {
  token: string | null
  user: AuthUser | null
} {
  if (typeof window === "undefined") {
    return { token: null, user: null }
  }

  const token = localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN)
  const userJson = localStorage.getItem(AUTH_STORAGE_KEYS.USER)

  let user: AuthUser | null = null
  if (userJson) {
    try {
      user = JSON.parse(userJson)
    } catch {
      user = null
    }
  }

  return { token, user }
}

/**
 * Xóa auth data khỏi localStorage
 */
export function clearAuthData(): void {
  if (typeof window === "undefined") return

  localStorage.removeItem(AUTH_STORAGE_KEYS.TOKEN)
  localStorage.removeItem(AUTH_STORAGE_KEYS.USER)
  localStorage.removeItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN)
  localStorage.removeItem(AUTH_STORAGE_KEYS.ACCOUNT_ID)
  // Legacy cleanup
  localStorage.removeItem(AUTH_STORAGE_KEYS.LEGACY_ACCESS_TOKEN)
}
