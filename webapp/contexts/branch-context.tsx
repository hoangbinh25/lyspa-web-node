"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { useAuth } from "@/contexts/auth-context"
import { queryClient } from "@/queries"

interface BranchContextValue {
  selectedBranchId: number | null
  setSelectedBranchId: (id: number | null) => void
}

const BranchContext = createContext<BranchContextValue | undefined>(undefined)

export const BranchProvider = ({ children }: { children: React.ReactNode }) => {
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)
  const { isAuthenticated, isLoading } = useAuth()

  useEffect(() => {
    if (typeof window === "undefined") return
    const stored = window.localStorage.getItem("selected_branch_id")
    if (!stored) return
    const parsed = Number(stored)
    setSelectedBranchId(Number.isNaN(parsed) ? null : parsed)
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    if (selectedBranchId === null || Number.isNaN(selectedBranchId)) {
      window.localStorage.removeItem("selected_branch_id")
      return
    }
    window.localStorage.setItem("selected_branch_id", String(selectedBranchId))
  }, [selectedBranchId])

  useEffect(() => {
    if (isLoading || !isAuthenticated) return
    queryClient.invalidateQueries()
  }, [selectedBranchId, isAuthenticated, isLoading])

  useEffect(() => {
    if (typeof window === "undefined") return
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== "selected_branch_id") return
      const nextValue = event.newValue ? Number(event.newValue) : null
      setSelectedBranchId((prev) => (prev === nextValue ? prev : nextValue))
    }
    window.addEventListener("storage", handleStorage)
    return () => window.removeEventListener("storage", handleStorage)
  }, [])

  const value = useMemo(
    () => ({ selectedBranchId, setSelectedBranchId }),
    [selectedBranchId],
  )

  return <BranchContext.Provider value={value}>{children}</BranchContext.Provider>
}

export const useBranch = () => {
  const context = useContext(BranchContext)
  if (!context) {
    throw new Error("useBranch must be used within BranchProvider")
  }
  return context
}
