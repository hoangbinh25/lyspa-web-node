"use client"

import type React from "react"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import type { Permission } from "@/lib/auth/types"

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredPermissions?: Permission[]
  requiredRoles?: string[]
  requireAll?: boolean // If true, user must have ALL permissions/roles. If false, ANY permission/role is enough
  fallback?: React.ReactNode
}

/**
 * Component to protect routes based on authentication and permissions/roles
 *
 * Usage:
 * <ProtectedRoute requiredRoles={["Admin", "Manager"]}>
 *   <AdminPage />
 * </ProtectedRoute>
 *
 * <ProtectedRoute requiredPermissions={[Permission.MANAGE_EMPLOYEES]}>
 *   <EmployeesPage />
 * </ProtectedRoute>
 */
export function ProtectedRoute({
  children,
  requiredPermissions,
  requiredRoles,
  requireAll = false,
  fallback,
}: ProtectedRouteProps) {
  const router = useRouter()
  const { isAuthenticated, isLoading, hasPermission, hasAllPermissions, hasAnyPermission, hasRole } = useAuth()

  useEffect(() => {
    if (isLoading) return

    // Not authenticated -> redirect to login
    if (!isAuthenticated) {
      router.push("/auth/login")
      return
    }

    // Check role-based access
    if (requiredRoles && requiredRoles.length > 0) {
      if (!hasRole(requiredRoles)) {
        router.push("/403") // Forbidden page
        return
      }
    }

    // Check permission-based access
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasAccess = requireAll ? hasAllPermissions(requiredPermissions) : hasAnyPermission(requiredPermissions)

      if (!hasAccess) {
        router.push("/403") // Forbidden page
        return
      }
    }
  }, [
    isAuthenticated,
    isLoading,
    requiredPermissions,
    requiredRoles,
    requireAll,
    router,
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
    hasRole,
  ])

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    )
  }

  // Not authenticated or no permission
  if (!isAuthenticated) {
    return fallback || null
  }

  // Check permissions
  if (requiredPermissions && requiredPermissions.length > 0) {
    const hasAccess = requireAll ? hasAllPermissions(requiredPermissions) : hasAnyPermission(requiredPermissions)

    if (!hasAccess) {
      return fallback || null
    }
  }

  // Check roles
  if (requiredRoles && requiredRoles.length > 0) {
    if (!hasRole(requiredRoles)) {
      return fallback || null
    }
  }

  return <>{children}</>
}
