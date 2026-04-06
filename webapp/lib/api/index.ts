import axios from "axios"
import qs from "qs"
import { clearAuthData, AUTH_STORAGE_KEYS, getStoredAuthData, mergeAuthUser, parseUserFromToken, saveAuthData } from "@/lib/auth/utils"
import type { AuthUser } from "@/lib/auth/types"

type AuthTokenBundle = {
  accessToken?: string
  refreshToken?: string
  accountId?: string
  expiresIn?: number
}

let refreshRequestPromise: Promise<AuthTokenBundle | null> | null = null

export const api = axios.create({
  baseURL: "/api",
  headers: {
    Accept: "application/json",
  },
  paramsSerializer: (params) => qs.stringify(params, { arrayFormat: "repeat" }),
})

function getValue<T = string>(source: any, ...keys: string[]): T | undefined {
  for (const key of keys) {
    if (source && source[key] !== undefined && source[key] !== null) {
      return source[key] as T
    }
  }
  return undefined
}

function extractAuthTokenBundle(data: any): AuthTokenBundle {
  const items = data?.items
  const tokenItem = items?.token

  if (typeof tokenItem === "string") {
    return {
      accessToken: tokenItem,
      refreshToken: getValue<string>(items, "refreshToken", "refresh_token"),
      accountId: getValue<string>(items, "accountId", "account_id"),
      expiresIn: getValue<number>(items, "expiresIn", "expires_in"),
    }
  }

  if (tokenItem && typeof tokenItem === "object") {
    return {
      accessToken: getValue<string>(tokenItem, "accessToken", "access_token"),
      refreshToken: getValue<string>(tokenItem, "refreshToken", "refresh_token"),
      accountId: getValue<string>(tokenItem, "accountId", "account_id"),
      expiresIn: getValue<number>(tokenItem, "expiresIn", "expires_in"),
    }
  }

  if (items && typeof items === "object") {
    return {
      accessToken: getValue<string>(items, "accessToken", "access_token"),
      refreshToken: getValue<string>(items, "refreshToken", "refresh_token"),
      accountId: getValue<string>(items, "accountId", "account_id"),
      expiresIn: getValue<number>(items, "expiresIn", "expires_in"),
    }
  }

  return {}
}

function persistAuthBundle(data: any): AuthTokenBundle | null {
  if (typeof window === "undefined") return null

  const bundle = extractAuthTokenBundle(data)
  if (!bundle.accessToken) {
    return null
  }

  api.defaults.headers.common["Authorization"] = `Bearer ${bundle.accessToken}`

  const employee = data?.items?.employee
  const userFromToken = parseUserFromToken(bundle.accessToken)
  const userFromEmployee: AuthUser | null =
    employee && typeof employee === "object"
      ? {
          id: String(employee.id ?? ""),
          code: String(employee.code ?? ""),
          name: String(employee.full_name ?? ""),
          email: String(employee.email ?? ""),
          phoneNumber: String(employee.phone_number ?? ""),
          avatar: employee.avatar ? String(employee.avatar) : undefined,
          positionId: Number(employee.position_id ?? 0),
          positionName: employee.position_name ? String(employee.position_name) : undefined,
          role: userFromToken?.role || "None",
          branchIds: Array.isArray(employee.branch_ids) ? employee.branch_ids.map((b: any) => String(b)) : [],
        }
      : null

  const { user: storedUser } = getStoredAuthData()
  const user = mergeAuthUser(storedUser, userFromEmployee ?? userFromToken)
  if (user) {
    saveAuthData(bundle.accessToken, user, bundle.refreshToken, bundle.accountId)
  } else {
    localStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, bundle.accessToken)
    localStorage.setItem(AUTH_STORAGE_KEYS.LEGACY_ACCESS_TOKEN, bundle.accessToken)
    if (bundle.refreshToken) {
      localStorage.setItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN, bundle.refreshToken)
    }
    if (bundle.accountId) {
      localStorage.setItem(AUTH_STORAGE_KEYS.ACCOUNT_ID, bundle.accountId)
    }
  }

  return bundle
}

function shouldSkipRefresh(url?: string): boolean {
  if (!url) return false

  const normalized = url.toLowerCase()
  return normalized.includes("/auth/login") || normalized.includes("/auth/refresh-token")
}

api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token =
        localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN) || localStorage.getItem(AUTH_STORAGE_KEYS.LEGACY_ACCESS_TOKEN)
      if (token) {
        const headers = axios.AxiosHeaders.from(config.headers ?? {})
        headers.set("Authorization", `Bearer ${token}`)
        config.headers = headers
      }
    }
    return config
  },
  (error) => Promise.reject(error),
)

export async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null

  if (refreshRequestPromise) {
    const existingResult = await refreshRequestPromise
    return existingResult?.accessToken ?? null
  }

  const refreshToken = localStorage.getItem(AUTH_STORAGE_KEYS.REFRESH_TOKEN)
  const accountId = localStorage.getItem(AUTH_STORAGE_KEYS.ACCOUNT_ID)

  if (!refreshToken || !accountId) {
    return null
  }

  refreshRequestPromise = axios
    .post("/api/auth/refresh-token", {
      account_id: accountId,
      refresh_token: refreshToken,
    })
    .then((response) => {
      const isSuccess =
        response.data && typeof response.data.is_success === "boolean" ? response.data.is_success : response.status < 400

      if (!isSuccess) {
        return null
      }

      return persistAuthBundle(response.data)
    })
    .catch((refreshError) => {
      console.error("Token refresh failed:", refreshError)
      return null
    })
    .finally(() => {
      refreshRequestPromise = null
    })

  const result = await refreshRequestPromise
  return result?.accessToken ?? null
}

api.interceptors.response.use(
  (response) => {
    const isMutation = ["post", "put", "delete", "patch"].includes(response.config.method?.toLowerCase() || "")

    if (isMutation && response.data && typeof response.data.is_success === "boolean") {
      const hasErrorMessage = Boolean(response.data.error_message)
      const statusCode = response.data.status_code
      const isNonSuccessStatus = typeof statusCode === "number" ? ![0, 200].includes(statusCode) : false

      if (!response.data.is_success && (hasErrorMessage || isNonSuccessStatus)) {
        const requestError = new Error(response.data.error_message || "Có lỗi xảy ra")
        ;(requestError as any).response = response
        ;(requestError as any).data = response.data
        throw requestError
      }
    }

    if (typeof window !== "undefined") {
      const data = response.data
      const isSuccess = data && typeof data.is_success === "boolean" ? data.is_success : true
      const bundle = extractAuthTokenBundle(data)

      if (isSuccess && bundle.accessToken) {
        persistAuthBundle(data)
      }
    }

    return response
  },
  async (error) => {
    if (error.response?.data?.error_message) {
      error.message = error.response.data.error_message
    }

    const originalRequest = error.config

    if (error.response?.status === 403) {
      console.error("Access denied: Insufficient permissions")
      error.message = error.response.data?.error_message || "Bạn không có quyền truy cập chức năng này"
      return Promise.reject(error)
    }

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkipRefresh(originalRequest.url)
    ) {
      originalRequest._retry = true

      try {
        const newAccessToken = await refreshAccessToken()

        if (newAccessToken) {
          originalRequest.headers = originalRequest.headers || {}
          if (typeof originalRequest.headers.set === "function") {
            originalRequest.headers.set("Authorization", `Bearer ${newAccessToken}`)
          } else {
            originalRequest.headers["Authorization"] = `Bearer ${newAccessToken}`
          }

          return api(originalRequest)
        }

        handleLogout()
        return Promise.reject(error)
      } catch (refreshError) {
        console.error("Error during token refresh:", refreshError)
        handleLogout()
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  },
)

function handleLogout() {
  clearAuthData()
  if (typeof window !== "undefined") {
    window.location.href = "/auth/login"
  }
}
