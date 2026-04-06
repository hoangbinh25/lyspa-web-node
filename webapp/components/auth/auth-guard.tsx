"use client"

import type React from "react"
import { useAuth } from "@/contexts/auth-context"
import { Loader2 } from 'lucide-react'

interface AuthGuardProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function AuthGuard({ children, fallback }: AuthGuardProps) {
  const { isLoading, isAuthenticated } = useAuth()

  if (isLoading) {
    return (
      fallback || (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <p className="text-slate-600">Đang tải...</p>
          </div>
        </div>
      )
    )
  }

  if (!isAuthenticated) {
    // AuthProvider sẽ redirect, nhưng hiển thị loading trong khi chờ
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <p className="text-slate-600">Đang chuyển hướng...</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
