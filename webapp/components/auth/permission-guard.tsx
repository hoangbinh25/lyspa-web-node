"use client"

import type React from "react"
import { useAuth } from "@/contexts/auth-context"
import { Permission } from "@/lib/auth/types"
import { Shield, Lock } from 'lucide-react'

interface PermissionGuardProps {
  permission?: Permission
  permissions?: Permission[]
  requireAll?: boolean // true = cần tất cả permissions, false = cần ít nhất 1
  children: React.ReactNode
  fallback?: React.ReactNode
  showAccessDenied?: boolean
}

export function PermissionGuard({
  permission,
  permissions,
  requireAll = false,
  children,
  fallback,
  showAccessDenied = false,
}: PermissionGuardProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  let hasAccess = false

  if (permission) {
    hasAccess = hasPermission(permission)
  } else if (permissions && permissions.length > 0) {
    hasAccess = requireAll 
      ? hasAllPermissions(permissions) 
      : hasAnyPermission(permissions)
  } else {
    // Không có permission requirement -> cho phép
    hasAccess = true
  }

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>
    }
    
    if (showAccessDenied) {
      return <AccessDeniedMessage />
    }
    
    return null
  }

  return <>{children}</>
}

function AccessDeniedMessage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
        <Lock className="w-8 h-8 text-red-600" />
      </div>
      <h2 className="text-xl font-semibold text-slate-900 mb-2">
        Không có quyền truy cập
      </h2>
      <p className="text-slate-600 text-center max-w-md">
        Bạn không có quyền truy cập vào trang này. 
        Vui lòng liên hệ quản trị viên nếu bạn cần được cấp quyền.
      </p>
    </div>
  )
}

// HOC version for page protection
export function withPermission<P extends object>(
  Component: React.ComponentType<P>,
  permission: Permission,
  options?: { showAccessDenied?: boolean }
) {
  return function ProtectedComponent(props: P) {
    return (
      <PermissionGuard 
        permission={permission} 
        showAccessDenied={options?.showAccessDenied ?? true}
      >
        <Component {...props} />
      </PermissionGuard>
    )
  }
}
