"use client"

import { useState } from "react"
import { useAuth } from "@/contexts/auth-context"
import { Permission, RolePermissions } from "@/lib/auth/types"
import { JobPosition, JobPositionLabel } from "@/lib/types/enum"
import { PermissionGuard } from "@/components/auth/permission-guard"
import { Shield, Users, ShoppingCart, Package, Briefcase, Building2, BarChart3, Warehouse, CreditCard, Percent, Settings, Check, X, ChevronDown, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// Permission categories for display
const permissionCategories = [
  {
    name: "Tổng quan",
    icon: BarChart3,
    permissions: [Permission.VIEW_DASHBOARD],
  },
  {
    name: "Khách hàng",
    icon: Users,
    permissions: [
      Permission.VIEW_CUSTOMERS,
      Permission.CREATE_CUSTOMER,
      Permission.EDIT_CUSTOMER,
      Permission.DELETE_CUSTOMER,
    ],
  },
  {
    name: "Đơn hàng",
    icon: ShoppingCart,
    permissions: [
      Permission.VIEW_ORDERS,
      Permission.CREATE_ORDER,
      Permission.EDIT_ORDER,
      Permission.DELETE_ORDER,
    ],
  },
  {
    name: "Sản phẩm",
    icon: Package,
    permissions: [
      Permission.VIEW_PRODUCTS,
      Permission.CREATE_PRODUCT,
      Permission.EDIT_PRODUCT,
      Permission.DELETE_PRODUCT,
    ],
  },
  {
    name: "Dịch vụ",
    icon: Briefcase,
    permissions: [
      Permission.VIEW_SERVICES,
      Permission.CREATE_SERVICE,
      Permission.EDIT_SERVICE,
      Permission.DELETE_SERVICE,
    ],
  },
  {
    name: "Nhân viên",
    icon: Users,
    permissions: [
      Permission.VIEW_EMPLOYEES,
      Permission.CREATE_EMPLOYEE,
      Permission.EDIT_EMPLOYEE,
      Permission.DELETE_EMPLOYEE,
      Permission.EMPLOYEE_ROLE_ASSIGN,
    ],
  },
  {
    name: "Chi nhánh",
    icon: Building2,
    permissions: [
      Permission.VIEW_BRANCHES,
      Permission.CREATE_BRANCH,
      Permission.EDIT_BRANCH,
      Permission.DELETE_BRANCH,
    ],
  },
  {
    name: "Báo cáo",
    icon: BarChart3,
    permissions: [Permission.VIEW_REPORTS, Permission.EXPORT_REPORTS],
  },
  {
    name: "Kho hàng",
    icon: Warehouse,
    permissions: [Permission.VIEW_WAREHOUSE, Permission.MANAGE_WAREHOUSE],
  },
  {
    name: "Thẻ & Khuyến mãi",
    icon: CreditCard,
    permissions: [
      Permission.VIEW_CARDS,
      Permission.MANAGE_CARDS,
      Permission.VIEW_PROMOTIONS,
      Permission.MANAGE_PROMOTIONS,
    ],
  },
  {
    name: "Hoa hồng",
    icon: Percent,
    permissions: [Permission.VIEW_COMMISSION, Permission.MANAGE_COMMISSION],
  },
  {
    name: "Hệ thống",
    icon: Settings,
    permissions: [
      Permission.VIEW_PERMISSIONS,
      Permission.MANAGE_PERMISSIONS,
      Permission.ADMIN_PANEL,
      Permission.MANAGE_SYSTEM,
    ],
  },
]

// Permission labels
const permissionLabels: Record<Permission, string> = {
  [Permission.VIEW_DASHBOARD]: "Xem tổng quan",
  [Permission.VIEW_CUSTOMERS]: "Xem khách hàng",
  [Permission.CREATE_CUSTOMER]: "Tạo khách hàng",
  [Permission.EDIT_CUSTOMER]: "Sửa khách hàng",
  [Permission.DELETE_CUSTOMER]: "Xóa khách hàng",
  [Permission.VIEW_ORDERS]: "Xem đơn hàng",
  [Permission.CREATE_ORDER]: "Tạo đơn hàng",
  [Permission.EDIT_ORDER]: "Sửa đơn hàng",
  [Permission.DELETE_ORDER]: "Xóa đơn hàng",
  [Permission.VIEW_PRODUCTS]: "Xem sản phẩm",
  [Permission.CREATE_PRODUCT]: "Tạo sản phẩm",
  [Permission.EDIT_PRODUCT]: "Sửa sản phẩm",
  [Permission.DELETE_PRODUCT]: "Xóa sản phẩm",
  [Permission.VIEW_SERVICES]: "Xem dịch vụ",
  [Permission.CREATE_SERVICE]: "Tạo dịch vụ",
  [Permission.EDIT_SERVICE]: "Sửa dịch vụ",
  [Permission.DELETE_SERVICE]: "Xóa dịch vụ",
  [Permission.VIEW_EMPLOYEES]: "Xem nhân viên",
  [Permission.CREATE_EMPLOYEE]: "Tạo nhân viên",
  [Permission.EDIT_EMPLOYEE]: "Sửa nhân viên",
  [Permission.DELETE_EMPLOYEE]: "Xóa nhân viên",
  [Permission.EMPLOYEE_ROLE_ASSIGN]: "Gán role nhân viên",
  [Permission.VIEW_BRANCHES]: "Xem chi nhánh",
  [Permission.CREATE_BRANCH]: "Tạo chi nhánh",
  [Permission.EDIT_BRANCH]: "Sửa chi nhánh",
  [Permission.DELETE_BRANCH]: "Xóa chi nhánh",
  [Permission.VIEW_REPORTS]: "Xem báo cáo",
  [Permission.EXPORT_REPORTS]: "Xuất báo cáo",
  [Permission.VIEW_WAREHOUSE]: "Xem kho hàng",
  [Permission.MANAGE_WAREHOUSE]: "Quản lý kho hàng",
  [Permission.VIEW_CARDS]: "Xem thẻ",
  [Permission.MANAGE_CARDS]: "Quản lý thẻ",
  [Permission.VIEW_PROMOTIONS]: "Xem khuyến mãi",
  [Permission.MANAGE_PROMOTIONS]: "Quản lý khuyến mãi",
  [Permission.VIEW_COMMISSION]: "Xem hoa hồng",
  [Permission.MANAGE_COMMISSION]: "Quản lý hoa hồng",
  [Permission.VIEW_PERMISSIONS]: "Xem phân quyền",
  [Permission.MANAGE_PERMISSIONS]: "Quản lý phân quyền",
  [Permission.ADMIN_PANEL]: "Truy cập Admin",
  [Permission.MANAGE_SYSTEM]: "Quản lý hệ thống",
}

export default function PermissionsPage() {
  const { user, hasPermission } = useAuth()
  const [expandedCategories, setExpandedCategories] = useState<string[]>(
    permissionCategories.map((c) => c.name)
  )
  const [selectedRole, setSelectedRole] = useState<number>(user?.positionId ?? 0)

  const toggleCategory = (name: string) => {
    setExpandedCategories((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    )
  }

  const rolePermissions = RolePermissions[selectedRole] || []

  return (
    <div className="flex-1 overflow-auto p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Phân quyền</h1>
              <p className="text-slate-600">
                Quản lý quyền truy cập theo vai trò trong hệ thống
              </p>
            </div>
          </div>
        </div>

        {/* Current User Info */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Thông tin tài khoản</CardTitle>
            <CardDescription>Quyền hạn của bạn trong hệ thống</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-slate-500">Họ tên</p>
                <p className="font-medium">{user?.name || "N/A"}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Mã nhân viên</p>
                <p className="font-medium">{user?.code || "N/A"}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Email</p>
                <p className="font-medium">{user?.email || "N/A"}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Vai trò</p>
                <Badge 
                  variant={user?.positionId === 2 ? "default" : "secondary"}
                  className={cn(
                    user?.positionId === 2 && "bg-blue-600"
                  )}
                >
                  {JobPositionLabel[user?.positionId as keyof typeof JobPositionLabel] || "Nhân viên"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Role Selector - Only for admins */}
        <PermissionGuard permission={Permission.MANAGE_PERMISSIONS}>
          <Card className="mb-6">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Xem quyền theo vai trò</CardTitle>
              <CardDescription>Chọn vai trò để xem danh sách quyền</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {Object.entries(JobPosition)
                  .filter(([key]) => isNaN(Number(key)))
                  .map(([key, value]) => (
                    <Button
                      key={key}
                      variant={selectedRole === value ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedRole(value as number)}
                      className={cn(
                        selectedRole === value && "bg-blue-600 hover:bg-blue-700"
                      )}
                    >
                      {JobPositionLabel[value as keyof typeof JobPositionLabel]}
                    </Button>
                  ))}
              </div>
            </CardContent>
          </Card>
        </PermissionGuard>

        {/* Permissions Grid */}
        <div className="grid gap-4">
          {permissionCategories.map((category) => {
            const Icon = category.icon
            const isExpanded = expandedCategories.includes(category.name)
            const categoryPermissions = category.permissions
            const grantedCount = categoryPermissions.filter((p) =>
              rolePermissions.includes(p)
            ).length

            return (
              <Card key={category.name}>
                <button
                  onClick={() => toggleCategory(category.name)}
                  className="w-full"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                          <Icon className="w-4 h-4 text-slate-600" />
                        </div>
                        <div className="text-left">
                          <CardTitle className="text-base">{category.name}</CardTitle>
                          <CardDescription>
                            {grantedCount}/{categoryPermissions.length} quyền được cấp
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={grantedCount === categoryPermissions.length ? "default" : "secondary"}>
                          {grantedCount === categoryPermissions.length ? "Đầy đủ" : `${grantedCount}/${categoryPermissions.length}`}
                        </Badge>
                        {isExpanded ? (
                          <ChevronDown className="w-5 h-5 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                    </div>
                  </CardHeader>
                </button>

                {isExpanded && (
                  <CardContent className="pt-0">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {categoryPermissions.map((permission) => {
                        const hasAccess = rolePermissions.includes(permission)
                        return (
                          <div
                            key={permission}
                            className={cn(
                              "flex items-center justify-between p-3 rounded-lg border",
                              hasAccess
                                ? "bg-green-50 border-green-200"
                                : "bg-slate-50 border-slate-200"
                            )}
                          >
                            <span className={cn(
                              "text-sm",
                              hasAccess ? "text-green-900" : "text-slate-500"
                            )}>
                              {permissionLabels[permission]}
                            </span>
                            {hasAccess ? (
                              <Check className="w-4 h-4 text-green-600" />
                            ) : (
                              <X className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>

        {/* Legend */}
        <div className="mt-6 p-4 bg-slate-50 rounded-lg">
          <h3 className="text-sm font-medium text-slate-900 mb-3">Chú thích vai trò</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-start gap-2">
              <Badge variant="secondary">Nhân viên</Badge>
              <span className="text-sm text-slate-600">
                Quyền cơ bản: xem và tạo đơn hàng
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Badge variant="secondary">Quản lý</Badge>
              <span className="text-sm text-slate-600">
                Quản lý nhân viên, báo cáo chi nhánh
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Badge className="bg-blue-600">Admin</Badge>
              <span className="text-sm text-slate-600">
                Toàn quyền hệ thống
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
