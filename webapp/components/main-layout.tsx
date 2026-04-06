"use client"

import type React from "react"
import { useMemo, useRef, useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Building2, ChevronDown, LogOut, Shield, TimerReset, UserCircle2 } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useBranch } from "@/contexts/branch-context"
import { JobPositionLabel } from "@/lib/types/enum"
import { useGetBranchList } from "@/queries/branches"
import type { IBranchListItem } from "@/lib/api/branch"
import { Permission } from "@/lib/auth/types"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { BranchModal } from "@/components/branches/branch-modal"

type MenuItem = {
  label: string
  href: string
  adminOnly?: boolean
}

const megaMenuData: Record<string, Record<string, MenuItem[]>> = {
  "Danh mục": {
    "THÔNG TIN CỬA HÀNG": [
      { label: "Thông tin chung", href: "/" },
      { label: "Quản lý chi nhánh", href: "/branches" },
    ],
    "SẢN PHẨM": [
      { label: "Danh mục sản phẩm", href: "/products" },
      { label: "Quản lý kho hàng", href: "/warehouse" },
    ],
    "DỊCH VỤ": [
      { label: "Danh mục dịch vụ", href: "/services" },
      { label: "Hoa hồng nhân viên", href: "/employee-commission" },
    ],
    THẺ: [
      { label: "Quản lý loại thẻ", href: "/cards" },
      { label: "Mã giảm giá", href: "/promotions" },
    ],
    "NHÂN VIÊN": [
      { label: "Danh sách nhân viên", href: "/employees" },
      { label: "Quản lý phân quyền", href: "/admin/role-assignment", adminOnly: true },
      // { label: "Phân quyền", href: "/permissions" },
    ],
    "KHÁCH HÀNG": [
      { label: "Danh sách khách hàng", href: "/customers" },
      { label: "Đơn hàng", href: "/orders" },
    ],
  },
}

function NavLink({
  href,
  children,
  hasDropdown,
  onClick,
  onMouseEnter,
}: {
  href: string
  children: React.ReactNode
  hasDropdown?: boolean
  onClick?: () => void
  onMouseEnter?: () => void
}) {
  const pathname = usePathname()
  const active = pathname === href || pathname.startsWith(href + "/")

  return (
    <Link
      href={href}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={`relative shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${active ? "text-blue-600 bg-blue-50" : "text-slate-700 hover:text-slate-900 hover:bg-slate-50"
        }`}
    >
      {children}
      {active && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />}
    </Link>
  )
}

export const MainLayout = ({ children }: { children: React.ReactNode }) => {
  const [showMegaMenu, setShowMegaMenu] = useState(false)
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [isQuickBranchModalOpen, setIsQuickBranchModalOpen] = useState(false)
  const megaMenuTriggerRef = useRef<HTMLButtonElement>(null)
  const megaMenuPanelRef = useRef<HTMLDivElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const pathname = usePathname()

  const { user, isAuthenticated, isLoading, logout, hasAnyPermission } = useAuth()
  const { selectedBranchId, setSelectedBranchId } = useBranch()
  const { data: branches, isLoading: isBranchesLoading } = useGetBranchList({ page_size: 50 })
  const branchesData = useMemo<IBranchListItem[]>(
    () =>
      ((branches?.pages ?? []) as Array<{ items?: IBranchListItem[] }>).flatMap(
        (page) => page.items ?? [],
      ),
    [branches?.pages],
  )
  const normalizedRole = (user?.role || "").trim().toLowerCase()
  const canCreateOrManageBranches = hasAnyPermission([
    Permission.VIEW_BRANCHES,
    Permission.CREATE_BRANCH,
    Permission.EDIT_BRANCH,
    Permission.DELETE_BRANCH,
  ])
  const canViewReports = hasAnyPermission([Permission.VIEW_REPORTS])
  const userBranchIds = useMemo(
    () => new Set((user?.branchIds || []).map((id) => Number(id))),
    [user?.branchIds],
  )
  const availableBranches = useMemo(() => {
    if (!userBranchIds.size) {
      // Admin/Manager can still manage branches even when branch_ids is empty.
      if (normalizedRole === "admin" || normalizedRole === "manager" || canCreateOrManageBranches) return branchesData
      return []
    }
    return branchesData.filter((branch: IBranchListItem) => userBranchIds.has(branch.id))
  }, [branchesData, canCreateOrManageBranches, normalizedRole, userBranchIds])
  const isAuthPage = pathname?.startsWith("/auth/")

  const isAdmin = normalizedRole === "admin"
  const showNoBranchScreen =
    !isAuthPage &&
    isAuthenticated &&
    !isLoading &&
    !isBranchesLoading &&
    !availableBranches.length

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      const isInsideMegaMenuTrigger = megaMenuTriggerRef.current?.contains(target)
      const isInsideMegaMenuPanel = megaMenuPanelRef.current?.contains(target)

      if (!isInsideMegaMenuTrigger && !isInsideMegaMenuPanel) {
        setShowMegaMenu(false)
        setActiveMenu(null)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false)
      }
    }

    if (showMegaMenu || showUserMenu) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [showMegaMenu, showUserMenu])

  useEffect(() => {
    setShowMegaMenu(false)
    setActiveMenu(null)
    setShowUserMenu(false)
  }, [pathname])

  const closeMegaMenu = () => {
    setShowMegaMenu(false)
    setActiveMenu(null)
  }

  const handleMenuClick = (menuName: string) => {
    if (megaMenuData[menuName as keyof typeof megaMenuData]) {
      if (activeMenu === menuName && showMegaMenu) {
        closeMegaMenu()
      } else {
        setActiveMenu(menuName)
        setShowMegaMenu(true)
      }
    }
  }

  const handleMenuItemClick = (href: string) => {
    closeMegaMenu()
    router.push(href)
  }

  const handleLogout = () => {
    setShowUserMenu(false)
    logout()
  }

  const getRoleDisplay = (positionId: number) => {
    return JobPositionLabel[positionId as keyof typeof JobPositionLabel] || "Nhân viên"
  }

  useEffect(() => {
    if (user) {
      console.log("[v0] User data:", user)
      console.log("[v0] User positionId:", user.positionId)
      console.log("[v0] Is Admin:", isAdmin)
    }
  }, [user, isAdmin])

  useEffect(() => {
    if (!availableBranches.length) return
    if (selectedBranchId && availableBranches.some((branch) => branch.id === selectedBranchId)) {
      return
    }
    setSelectedBranchId(availableBranches[0].id)
  }, [availableBranches, selectedBranchId])

  if (isAuthPage) {
    return <>{children}</>
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return <>{children}</>
  }

  if (showNoBranchScreen) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100">
            <Building2 className="h-6 w-6 text-amber-700" />
          </div>
          {canCreateOrManageBranches ? (
            <>
              <h1 className="text-xl font-semibold text-slate-900">Chưa có chi nhánh nào</h1>
              <p className="mt-2 text-sm text-slate-600">
                Tài khoản của bạn có quyền quản lý chi nhánh. Vui lòng tạo chi nhánh đầu tiên để bắt đầu sử dụng hệ thống.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-xl font-semibold text-slate-900">Bạn chưa có chi nhánh</h1>
              <p className="mt-2 text-sm text-slate-600">
                Vui lòng liên hệ Quản trị viên để được gán chi nhánh trước khi sử dụng hệ thống.
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Tài khoản hiện tại không có quyền quản lý hoặc tạo chi nhánh.
              </p>
            </>
          )}
          <div className="mt-6 flex flex-col gap-2">
            {canCreateOrManageBranches && (
              <Button
                onClick={() => setIsQuickBranchModalOpen(true)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                Tạo chi nhánh
              </Button>
            )}
            <Button
              onClick={handleLogout}
              variant={canCreateOrManageBranches ? "outline" : "default"}
              className={`w-full ${canCreateOrManageBranches ? "border-slate-300 text-slate-700" : "bg-slate-900 hover:bg-slate-800 text-white"}`}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Đăng xuất
            </Button>
          </div>
        </div>
        <BranchModal
          isOpen={isQuickBranchModalOpen}
          onClose={() => setIsQuickBranchModalOpen(false)}
        />
      </div>
    )
  }

  return (
    <div className="h-screen bg-slate-50 flex flex-col">
      <header
        className={`bg-white border-b border-slate-200 flex-shrink-0 sticky top-0 z-50 transition-shadow duration-200 ${isScrolled ? "shadow-md" : "shadow-sm"
          }`}
      >
        <div className="flex h-14 items-center justify-between gap-3 px-3 lg:px-4 xl:px-6">
          <div className="flex min-w-0 items-center gap-3 lg:gap-4">
            <Link href="/" className="flex shrink-0 items-center space-x-2 group">
              <div className="w-9 h-9 bg-gradient-to-br rounded-md flex items-center justify-center text-[10px] font-bold text-white shadow-sm group-hover:shadow-md transition-shadow">
                <img className="w-9 h-9" src="/nau-moi.png" alt="" />
              </div>
              <span className="hidden text-lg font-semibold text-slate-900 transition-colors group-hover:text-blue-600 xl:block">
                HANI AESTHETIC
              </span>
              <span className="hidden text-base font-semibold text-slate-900 transition-colors group-hover:text-blue-600 lg:block xl:hidden">
                HANI
              </span>
            </Link>

            <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
              <NavLink href="/" onClick={closeMegaMenu}>Tổng quan</NavLink>
              <NavLink href="/cashier" onClick={closeMegaMenu}>Thu ngân</NavLink>
              <NavLink href="/customers" onClick={closeMegaMenu}>Khách hàng</NavLink>
              {canViewReports ? (
                <NavLink href="/reports/employee-revenue" onClick={closeMegaMenu}>
                  Báo cáo doanh thu
                </NavLink>
              ) : null}
              <div className="relative">
                <button
                  ref={megaMenuTriggerRef}
                  onClick={() => handleMenuClick("Danh mục")}
                  className={`relative flex shrink-0 items-center space-x-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${showMegaMenu && activeMenu === "Danh mục"
                    ? "text-blue-600 bg-blue-50"
                    : "text-slate-700 hover:text-slate-900 hover:bg-slate-50"
                    }`}
                >
                  <span>Danh mục</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${showMegaMenu && activeMenu === "Danh mục" ? "rotate-180" : ""
                      }`}
                  />
                  {showMegaMenu && activeMenu === "Danh mục" && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />
                  )}
                </button>
              </div>
            </nav>
          </div>

          <div className="flex shrink-0 items-center space-x-2 lg:space-x-3">
            <div className="flex shrink-0 items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
              <Select
                value={selectedBranchId?.toString() || ""}
                onValueChange={(value) => setSelectedBranchId(Number(value))}
              >
                <SelectTrigger className="h-8 w-[152px] border-slate-200 bg-white text-[13px] lg:w-[170px] xl:w-[180px]">
                  <SelectValue placeholder="Chọn chi nhánh" />
                </SelectTrigger>
                <SelectContent>
                  {availableBranches.map((branch: IBranchListItem) => (
                    <SelectItem key={branch.id} value={branch.id.toString()}>
                      {branch.branch_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <button
              onClick={() => router.push('/activity-logs')}
              className="relative group"
            >
              <div className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center group-hover:border-blue-300 group-hover:bg-blue-50 transition-all">
                <TimerReset className="w-4 h-4 text-slate-600 group-hover:text-blue-600 transition-colors" />
              </div>

            </button>

            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2.5 cursor-pointer hover:bg-slate-50 rounded-lg px-2.5 py-1.5 transition-colors border border-transparent hover:border-slate-200"
              >
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user.avatar || undefined} alt={user.name || user.code} className="object-cover" />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white text-[12px] font-semibold flex items-center justify-center w-8 h-8 rounded-full shadow-sm">
                    {user.name?.substring(0, 2).toUpperCase() || "US"}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden flex-col text-left xl:flex">
                  <span className="text-[13px] font-semibold leading-4 text-slate-900">{user.name || user.code}</span>
                  <span className="text-[11px] leading-4 text-slate-500">{getRoleDisplay(user.positionId)}</span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${showUserMenu ? "rotate-180" : ""}`}
                />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-lg shadow-lg border border-slate-200 py-2 z-50">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-sm font-medium text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                    <p className="text-xs text-slate-400 mt-1">Mã NV: {user.code}</p>
                  </div>

                  <Link
                    href="/account"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <UserCircle2 className="w-4 h-4 mr-3" />
                    Tài khoản của tôi
                  </Link>

                  <Link
                    href="/admin/positions"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Shield className="w-4 h-4 mr-3" />
                    Phân quyền
                  </Link>

                  <div className="border-t border-slate-100 mt-2 pt-2">
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4 mr-3" />
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {showMegaMenu && activeMenu && megaMenuData[activeMenu as keyof typeof megaMenuData] && (
          <div
            ref={megaMenuPanelRef}
            className="absolute top-full left-0 right-0 bg-white border-t border-slate-200 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <div className="max-w-[1400px] mx-auto px-6 py-7">
              <div className="grid grid-cols-6 gap-6">
                {Object.entries(megaMenuData[activeMenu as keyof typeof megaMenuData]).map(([category, links]) => (
                  <div key={category}>
                    <h3 className="mb-4 border-b-2 border-blue-500 pb-2 text-[11px] font-bold text-slate-900 uppercase tracking-wider">
                      {category}
                    </h3>
                    <ul className="space-y-2">
                      {links
                        .filter((link) => !link.adminOnly || isAdmin)
                        .map((link) => (
                          <li key={link.href}>
                            <button
                              onClick={() => handleMenuItemClick(link.href)}
                              className="block w-full rounded px-2 py-1.5 text-left text-[13px] text-slate-600 transition-all hover:translate-x-1 hover:bg-blue-50 hover:text-blue-600"
                            >
                              {link.label}
                            </button>
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </header>

      {children}
    </div>
  )
}
