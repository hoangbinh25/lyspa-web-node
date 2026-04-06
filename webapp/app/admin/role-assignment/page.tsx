"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Shield,
  Search,
  AlertCircle,
  Settings,
  ShieldQuestion,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useGetListEmployee, useUpdateEmployeeRole } from "@/queries/employee";
import type { IEmployeeListItem } from "@/lib/api/employee";
import { type EmployeeRole, RoleLabels, RoleColors } from "@/lib/auth/types";
import { PermissionGuard } from "@/components/auth/permission-guard";
import { Permission } from "@/lib/auth/types";
import { useAuth } from "@/contexts/auth-context";

export default function RoleAssignmentPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const router = useRouter();
  const { hasPermission, getUserRole } = useAuth();

  const isAdmin = getUserRole().toLowerCase() === "admin";
  const canAssignRole =
    isAdmin && hasPermission(Permission.EMPLOYEE_ROLE_ASSIGN);

  const { data: employees } = useGetListEmployee(
    {},
    { enabled: canAssignRole }
  );
  const employeesData = employees?.pages.flatMap((page) => page.items) || [];
  const { mutate: updateRole } = useUpdateEmployeeRole();

  const handleGoToPositions = () => {
    router.push("/admin/positions");
  };

  const handleRoleChange = (
    employeeId: number,
    newRole: number,
    employeeName: string
  ) => {
    updateRole(
      { employeeId, role: newRole },
      {
        onSuccess: (response) => {
          const message =
            response?.message ||
            `Đã cập nhật role cho ${employeeName} thành ${
              RoleLabels[newRole as EmployeeRole]
            }`;
          toast.success(message);
        },
        onError: (error) => {
          const message =
            error instanceof Error
              ? error.message
              : "Có lỗi xảy ra khi cập nhật role";
          toast.error(message);
        },
      }
    );
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredEmployees = employeesData.filter((emp: IEmployeeListItem) => {
    const matchesSearch =
      emp.full_name.toLowerCase().includes(normalizedSearch) ||
      (emp.code && emp.code.toLowerCase().includes(normalizedSearch)) ||
      emp.phone_number.includes(searchQuery);

    const matchesRole =
      roleFilter === "all" ||
      (emp.role !== undefined && emp.role.toString() === roleFilter);

    return matchesSearch && matchesRole;
  });

  const getRoleBadgeColor = (role: number | undefined) => {
    if (role === undefined) return "bg-gray-100 text-gray-700 border-gray-200";

    const roleEnum = role as EmployeeRole;
    const color = RoleColors[roleEnum];

    const colorMap: Record<string, string> = {
      red: "bg-red-50 text-red-700 border-red-200",
      orange: "bg-orange-50 text-orange-700 border-orange-200",
      blue: "bg-blue-50 text-blue-700 border-blue-200",
      green: "bg-green-50 text-green-700 border-green-200",
      gray: "bg-gray-50 text-gray-700 border-gray-200",
    };

    return colorMap[color] || "bg-gray-50 text-gray-700 border-gray-200";
  };

  return (
    <PermissionGuard
      permission={Permission.EMPLOYEE_ROLE_ASSIGN}
      showAccessDenied
    >
      <div className="flex-1 overflow-auto bg-slate-50/60 px-3 py-5 sm:px-4 lg:px-8 lg:py-8">
        <div className="mx-auto w-full max-w-7xl space-y-5 lg:space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Phân quyền
                </h1>
                <p className="text-sm text-slate-600">
                  Gán role (Admin, Manager, Cashier, Technicians) cho từng nhân
                  viên
                </p>
              </div>
            </div>
            <div className="space-x-2">
              <Button
                onClick={handleGoToPositions}
                className="self-start gap-2 bg-purple-600 text-white shadow-sm transition hover:bg-purple-700 focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2"
              >
                <Settings className="w-4 h-4" />
                Cấu hình phân quyền
              </Button>
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    className="self-start gap-2 text-purple-600 shadow-sm transition hover:bg-purple-200 focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2"
                    variant="ghost"
                  >
                    <ShieldQuestion className="w-4 h-4" />
                    Ghi chú
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-none">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-slate-700" />
                      Ghi chú và thống kê phân bổ quyền
                    </DialogTitle>
                    <DialogDescription>
                      Tổng hợp lưu ý và số liệu phân bổ role hiện tại
                    </DialogDescription>
                  </DialogHeader>

                  <div className="mt-4">
                    <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600" />
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-blue-900">Quan trọng: Role vs Position</h4>
                            <Badge variant="outline" className="border-blue-200 bg-white text-blue-700">
                              Lưu ý
                            </Badge>
                          </div>
                          <p className="text-sm text-blue-700">
                            <strong>Role</strong> quyết định quyền truy cập hệ thống (cố định: Admin, Manager,
                            Cashier, Technicians).
                          </p>
                          <p className="text-sm text-blue-700">
                            <strong>Position (Chức vụ)</strong> là chức danh công việc (có thể thay đổi: Giám đốc,
                            Trưởng phòng, Nhân viên...).
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 rounded-md border border-blue-100 bg-white/70 px-3 py-2 text-sm text-blue-700">
                        Quyền truy cập hệ thống được xác định theo <strong>role</strong> của nhân viên. Cấu hình chi
                        tiết quyền theo role được quản lý tại trang <strong>Cấu hình phân quyền</strong>.
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[5fr_2fr] lg:gap-6 xl:grid-cols-[7fr_3fr]">
            <div className="space-y-6">
              <Card className="shadow-sm border-slate-200/80">
                <CardHeader className="pb-3 lg:pb-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <CardTitle>
                        Danh sách nhân viên ({filteredEmployees.length})
                      </CardTitle>
                      <CardDescription>
                        Chọn role phù hợp cho từng nhân viên
                      </CardDescription>
                    </div>
                    <div className="flex w-full flex-col gap-3 lg:w-auto lg:flex-row lg:items-center">
                      <div className="relative flex-1 min-w-[240px] shadow-sm ring-1 ring-slate-300 rounded-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                          placeholder="Tìm theo tên, mã nhân viên, số điện thoại..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <Select value={roleFilter} onValueChange={setRoleFilter}>
                        <SelectTrigger className="w-full lg:w-52 xl:w-56 shadow-sm ring-1 ring-slate-300">
                          <SelectValue placeholder="Lọc theo role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Tất cả role</SelectItem>
                          <SelectItem value="0">Admin</SelectItem>
                          <SelectItem value="1">Manager</SelectItem>
                          <SelectItem value="2">Cashier</SelectItem>
                          <SelectItem value="3">Technicians</SelectItem>
                          <SelectItem value="4">
                            None (Chưa phân quyền)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-3 lg:pt-4">
                  <div className="space-y-3">
                    {filteredEmployees.length > 0 ? (
                      filteredEmployees.map((employee: IEmployeeListItem) => (
                        <div
                          key={employee.id}
                          className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50 md:flex-row md:items-center md:justify-between"
                        >
                          <div className="flex flex-1 items-center gap-4">
                            <Avatar className="h-12 w-12 ring-2 ring-slate-200">
                              <AvatarImage
                                src={employee.avatar || "/placeholder.svg"}
                              />
                              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                                {employee.full_name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>

                            <div className="flex-1">
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                                <h4 className="font-semibold text-slate-900">
                                  {employee.full_name}
                                </h4>
                                <Badge variant="outline" className="text-xs">
                                  {employee.code}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-sm leading-relaxed text-slate-600">
                                <span>{employee.phone_number}</span>
                                <span className="text-slate-300">•</span>
                                <span>{employee.email}</span>
                                <span className="text-slate-300">•</span>
                                <Badge
                                  variant="outline"
                                  className="border-blue-200 bg-blue-50 text-blue-700"
                                >
                                  {employee.branch_name || "Không có"}
                                </Badge>
                                <span className="text-slate-300">•</span>
                                <Badge
                                  variant="outline"
                                  className="border-purple-200 bg-purple-50 text-purple-700"
                                >
                                  {employee.position_name || "Không có"}
                                </Badge>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col gap-2 md:min-w-[260px] md:flex-row md:flex-wrap md:items-center md:justify-end md:gap-3">
                            <div className="text-left md:text-right">
                              <p className="mb-1 text-xs text-slate-500">
                                Role hiện tại
                              </p>
                              <Badge
                                variant="outline"
                                className={getRoleBadgeColor(employee.role)}
                              >
                                {employee.role !== undefined
                                  ? RoleLabels[employee.role as EmployeeRole]
                                  : "Chưa phân quyền"}
                              </Badge>
                            </div>

                            <Select
                              value={employee.role?.toString() || "4"}
                              onValueChange={(value) =>
                                handleRoleChange(
                                  employee.id,
                                  Number(value),
                                  employee.full_name
                                )
                              }
                            >
                              <SelectTrigger className="w-full md:w-48">
                                <SelectValue placeholder="Chọn role" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0">
                                  <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 rounded-full bg-red-500" />
                                    <span>Admin - Toàn quyền</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="1">
                                  <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 rounded-full bg-orange-500" />
                                    <span>Manager - Quản lý</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="2">
                                  <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                                    <span>Cashier - Thu ngân</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="3">
                                  <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 rounded-full bg-green-500" />
                                    <span>Technicians - Kỹ thuật viên</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="4">
                                  <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 rounded-full bg-gray-500" />
                                    <span>None - Chưa phân quyền</span>
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-12 text-center">
                        <p className="text-slate-500">
                          Không tìm thấy nhân viên nào
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle>Thống kê phân bổ quyền theo role</CardTitle>
                  <CardDescription>Số lượng nhân viên hiện tại theo từng role</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Tổng nhân viên</p>
                      <p className="text-xs text-slate-500">Tất cả role</p>
                    </div>
                    <Badge variant="outline" className="border-slate-300 text-slate-700">
                      {employeesData.length}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {Object.entries(RoleLabels).map(([roleId, label]) => {
                      const count = employeesData.filter((e: IEmployeeListItem) => e.role === Number(roleId)).length
                      const roleEnum = Number(roleId) as EmployeeRole
                      const color = RoleColors[roleEnum]

                      const iconBg =
                        color === "red"
                          ? "bg-red-100 text-red-600"
                          : color === "orange"
                            ? "bg-orange-100 text-orange-600"
                            : color === "blue"
                              ? "bg-blue-100 text-blue-600"
                              : color === "green"
                                ? "bg-green-100 text-green-600"
                                : "bg-gray-100 text-gray-600"

                      return (
                        <div
                          key={roleId}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`flex h-9 w-9 items-center justify-center rounded-full ${iconBg}`}>
                              <Shield className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{label}</p>
                              <p className="text-xs text-slate-500">Role ID: {roleId}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold text-slate-900">{count}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </PermissionGuard>
  );
}
