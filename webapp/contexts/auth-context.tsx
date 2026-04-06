"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react"
import { useRouter, usePathname } from "next/navigation"
import type { AuthUser, AuthState, LoginRequest, LoginResponse } from "@/lib/auth/types"
import { Permission, RolePermissions, RoleNameToPositionId } from "@/lib/auth/types"
import {
  saveAuthData,
  getStoredAuthData,
  clearAuthData,
  isTokenExpired,
  parseUserFromToken,
  AUTH_STORAGE_KEYS,
  mergeAuthUser,
} from "@/lib/auth/utils"
import { api, refreshAccessToken } from "@/lib/api"

interface AuthContextValue extends AuthState {
  login: (credentials: LoginRequest) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  updateUser: (updates: Partial<AuthUser>) => void
  hasPermission: (permission: Permission) => boolean
  hasAnyPermission: (permissions: Permission[]) => boolean
  hasAllPermissions: (permissions: Permission[]) => boolean
  hasRole: (roles: string[]) => boolean
  getUserRole: () => string
}

const AuthContext = createContext<AuthContextValue | null>(null)

// Routes không cần auth
const PUBLIC_ROUTES = ["/auth/login"]

type CurrentUserResponse = {
  id?: number | string
  code?: string
  name?: string
  email?: string
  phone_number?: string
  avatar?: string
  position_id?: number | string
  position_name?: string
  role?: string
  branch_ids?: Array<number | string>
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()

  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
  })

  const hydrateUserFromServer = useCallback(async (baseUser: AuthUser | null): Promise<AuthUser | null> => {
    try {
      const response = await api.get<CurrentUserResponse>("/auth/me")
      const currentUser = response.data

      const hydratedUser: Partial<AuthUser> = {
        id: currentUser.id !== undefined && currentUser.id !== null ? String(currentUser.id) : baseUser?.id || "",
        code: currentUser.code || baseUser?.code || "",
        name: currentUser.name || baseUser?.name || "",
        email: currentUser.email || baseUser?.email || "",
        phoneNumber: currentUser.phone_number || baseUser?.phoneNumber,
        avatar: currentUser.avatar || baseUser?.avatar,
        positionId:
          currentUser.position_id !== undefined && currentUser.position_id !== null
            ? Number(currentUser.position_id)
            : (baseUser?.positionId ?? 0),
        positionName: currentUser.position_name || baseUser?.positionName,
        role: typeof currentUser.role === "string" ? currentUser.role : (baseUser?.role || "None"),
        branchIds: Array.isArray(currentUser.branch_ids)
          ? currentUser.branch_ids.map((branchId) => String(branchId))
          : (baseUser?.branchIds || []),
      }

      return mergeAuthUser(baseUser, hydratedUser)
    } catch {
      return baseUser
    }
  }, [])

  const shouldHydrateUser = useCallback((user: AuthUser | null) => {
    if (!user) return true
    if (!user.name?.trim()) return true
    if (!user.code?.trim()) return true
    if (user.code === user.id) return true
    if (/^\d+$/.test(user.code.trim())) return true
    return false
  }, [])

  useEffect(() => {
    const initAuth = async () => {
      const { token, user } = getStoredAuthData()

      if (token) {
        if (!isTokenExpired(token)) {
          let restoredUser = mergeAuthUser(user, parseUserFromToken(token))
          if (shouldHydrateUser(restoredUser)) {
            restoredUser = await hydrateUserFromServer(restoredUser)
          }
          if (restoredUser) {
            saveAuthData(token, restoredUser)
            setState({
              user: restoredUser,
              token,
              isLoading: false,
              isAuthenticated: true,
            })
            return
          }
        }

        const refreshedToken = await refreshAccessToken()
        if (refreshedToken) {
          let restoredUser = mergeAuthUser(user, parseUserFromToken(refreshedToken))
          if (shouldHydrateUser(restoredUser)) {
            restoredUser = await hydrateUserFromServer(restoredUser)
          }
          if (restoredUser) {
            saveAuthData(refreshedToken, restoredUser)
            setState({
              user: restoredUser,
              token: refreshedToken,
              isLoading: false,
              isAuthenticated: true,
            })
            return
          }
        }

        clearAuthData()
      }

      setState((prev) => ({
        ...prev,
        isLoading: false,
      }))
    }

    void initAuth()
  }, [hydrateUserFromServer, shouldHydrateUser])

  useEffect(() => {
    if (state.isLoading) return

    const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname?.startsWith(route))

    if (!state.isAuthenticated && !isPublicRoute) {
      router.push("/auth/login")
    } else if (state.isAuthenticated && pathname?.startsWith("/auth/login")) {
      router.push("/")
    }
  }, [state.isLoading, state.isAuthenticated, pathname, router])

  // Login function
  const login = useCallback(async (credentials: LoginRequest): Promise<{ success: boolean; error?: string }> => {
    try {
      setState((prev) => ({ ...prev, isLoading: true }))

      const response = await api.post<LoginResponse>("/auth/login", credentials)
      const data = response.data

      if (data.is_success && data.items) {
        const tokenItem = data.items.token
        const responseRefreshToken = data.items.refreshToken ?? (data.items as { refresh_token?: string }).refresh_token
        const responseAccountId = data.items.accountId ?? (data.items as { account_id?: string }).account_id
        const accessToken =
          typeof tokenItem === "string"
            ? tokenItem
            : tokenItem.accessToken ?? (tokenItem as { access_token?: string }).access_token
        const refreshToken =
          typeof tokenItem === "string"
            ? responseRefreshToken
            : tokenItem.refreshToken ??
              (tokenItem as { refresh_token?: string }).refresh_token ??
              responseRefreshToken
        const accountId =
          typeof tokenItem === "string"
            ? responseAccountId
            : tokenItem.accountId ?? (tokenItem as { account_id?: string }).account_id ?? responseAccountId

        if (!accessToken) {
          setState((prev) => ({ ...prev, isLoading: false }))
          return { success: false, error: "Không nhận được token từ server" }
        }

        // Parse user from token (now includes role)
        const userFromToken = parseUserFromToken(accessToken)

        // Ưu tiên employee từ response, fallback parse từ token
        const userFromEmployee: AuthUser | null = data.items.employee
          ? {
              id: String(data.items.employee.id ?? ""),
              code: data.items.employee.code ?? credentials.username,
              name: data.items.employee.full_name ?? "",
              email: data.items.employee.email ?? "",
              phoneNumber: data.items.employee.phone_number ?? "",
              avatar: data.items.employee.avatar ?? undefined,
              positionId: Number(data.items.employee.position_id ?? 0),
              positionName: data.items.employee.position_name ?? undefined,
              role: userFromToken?.role || "None", // Use role from token
              branchIds: Array.isArray(data.items.employee.branch_ids)
                ? data.items.employee.branch_ids.map((b) => String(b))
                : [],
            }
          : null

        const user: AuthUser = mergeAuthUser(userFromToken, userFromEmployee) || {
            id: "",
            code: credentials.username,
            name: "",
            email: "",
            positionId: 0,
            role: "None",
            branchIds: [],
          }

        // Lưu vào localStorage
        saveAuthData(accessToken, user, refreshToken, accountId)

        setState({
          user,
          token: accessToken,
          isLoading: false,
          isAuthenticated: true,
        })

        return { success: true }
      }

      setState((prev) => ({ ...prev, isLoading: false }))
      return { success: false, error: data.error_message || "Đăng nhập thất bại" }
    } catch (error: any) {
      setState((prev) => ({ ...prev, isLoading: false }))
      return {
        success: false,
        error: error?.response?.data?.error_message || error?.message || "Có lỗi xảy ra",
      }
    }
  }, [])

  const updateUser = useCallback((updates: Partial<AuthUser>) => {
    setState((prev) => {
      if (!prev.user || !prev.token) {
        return prev
      }

      const nextUser = mergeAuthUser(prev.user, updates)
      if (!nextUser) {
        return prev
      }

      const refreshToken =
        typeof window !== "undefined" ? localStorage.getItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN) || undefined : undefined
      const accountId =
        typeof window !== "undefined" ? localStorage.getItem(AUTH_STORAGE_KEYS.ACCOUNT_ID) || undefined : undefined

      saveAuthData(prev.token, nextUser, refreshToken, accountId)

      return {
        ...prev,
        user: nextUser,
      }
    })
  }, [])

  // Logout function
  const logout = useCallback(() => {
    clearAuthData()
    setState({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
    })
    router.push("/auth/login")
  }, [router])

  const isAdminUser = useCallback((): boolean => {
    const role = state.user?.role?.trim().toLowerCase()
    return role === "admin"
  }, [state.user?.role])

  // Permission check functions
  const getUserPermissions = useCallback((): Permission[] => {
    if (!state.user) return []

    // Admin luôn full quyền, không phụ thuộc position/branch assignment.
    if (isAdminUser()) {
      return Object.values(Permission)
    }

    const roleName = state.user.role
    if (roleName) {
      const roleEntry = Object.entries(RoleNameToPositionId).find(
        ([key]) => key.toLowerCase() === roleName.toLowerCase(),
      )

      if (roleEntry) {
        const [, rolePositionId] = roleEntry
        return RolePermissions[rolePositionId] || RolePermissions[0]
      }
    }

    return RolePermissions[state.user.positionId] || RolePermissions[0]
  }, [isAdminUser, state.user])

  const hasPermission = useCallback(
    (permission: Permission): boolean => {
      const permissions = getUserPermissions()
      return permissions.includes(permission)
    },
    [getUserPermissions],
  )

  const hasAnyPermission = useCallback(
    (permissions: Permission[]): boolean => {
      const userPermissions = getUserPermissions()
      return permissions.some((p) => userPermissions.includes(p))
    },
    [getUserPermissions],
  )

  const hasAllPermissions = useCallback(
    (permissions: Permission[]): boolean => {
      const userPermissions = getUserPermissions()
      return permissions.every((p) => userPermissions.includes(p))
    },
    [getUserPermissions],
  )

  const getUserRole = useCallback((): string => {
    return state.user?.role || "None"
  }, [state.user])

  const hasRole = useCallback(
    (roles: string[]): boolean => {
      const userRole = getUserRole()
      return roles.some((role) => role.toLowerCase() === userRole.toLowerCase())
    },
    [getUserRole],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      logout,
      updateUser,
      hasPermission,
      hasAnyPermission,
      hasAllPermissions,
      hasRole,
      getUserRole,
    }),
    [state, login, logout, updateUser, hasPermission, hasAnyPermission, hasAllPermissions, hasRole, getUserRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
