"use client";

import { PermissionGuard } from "@/components/auth/permission-guard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/contexts/auth-context";
import { RoleName, type RolePermissionItem } from "@/lib/api/role";
import {
  EmployeeRole,
  Permission,
  PositionIdToRoleName,
  RoleLabels,
} from "@/lib/auth/types";
import { cn } from "@/lib/utils";
import {
  useGetRolePermissions,
  useUpdateRolePermissions,
} from "@/queries/role-permission";
import { Loader2, RefreshCcw, Save, Settings, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const roles = [
  {
    id: EmployeeRole.Admin,
    label: "Quản trị viên (admin)",
    color: "bg-red-600",
  },
  { id: EmployeeRole.Manager, label: "Quản lý", color: "bg-orange-600" },
  { id: EmployeeRole.Cashier, label: "Thu ngân", color: "bg-blue-600" },
  { id: EmployeeRole.Technicians, label: "Nhân viên", color: "bg-green-600" },
  { id: EmployeeRole.None, label: "Không có", color: "bg-gray-600" },
];

const employeeRoleToRoleName: Record<EmployeeRole, RoleName> = {
  [EmployeeRole.Admin]: RoleName.Admin,
  [EmployeeRole.Manager]: RoleName.Manager,
  [EmployeeRole.Cashier]: RoleName.Cashier,
  [EmployeeRole.Technicians]: RoleName.Technicians,
  [EmployeeRole.None]: RoleName.None,
};

export default function AdminPositionsPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<EmployeeRole>(
    EmployeeRole.Admin
  );
  const [permissions, setPermissions] = useState<RolePermissionItem[]>([]);
  const [hasChanges, setHasChanges] = useState(false);

  const role = employeeRoleToRoleName[selectedRole];
  const roleLabel = PositionIdToRoleName[selectedRole];
  const { hasPermission, getUserRole } = useAuth();
  const canViewRolePermissions = hasPermission(Permission.EMPLOYEE_ROLE_ASSIGN);
  const canManageRolePermissions =
    canViewRolePermissions && getUserRole().toLowerCase() === "admin";
  const canEditSelectedRole =
    canManageRolePermissions && selectedRole !== EmployeeRole.Admin;

  const {
    data: rolePermissionData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetRolePermissions(role, { enabled: canViewRolePermissions });
  console.log(rolePermissionData, "rolePermissionData");
  const { mutate: savePermissions, isPending: isSaving } =
    useUpdateRolePermissions();

  useEffect(() => {
    if (rolePermissionData?.permissions) {
      const sortedPermissions = [...rolePermissionData.permissions].sort(
        (a, b) => a.code.localeCompare(b.code)
      );
      setPermissions(sortedPermissions);
      setHasChanges(false);
    }
  }, [rolePermissionData]);

  const groupedPermissions = useMemo(() => {
    const groups: Record<string, RolePermissionItem[]> = {};
    permissions.forEach((perm) => {
      const groupKey = perm.groupName || "Khác";
      if (!groups[groupKey]) groups[groupKey] = [];
      groups[groupKey].push(perm);
    });

    return Object.entries(groups)
      .map(([groupName, perms]) => ({
        groupName,
        permissions: perms.sort((a, b) => a.code.localeCompare(b.code)),
      }))
      .sort((a, b) => a.groupName.localeCompare(b.groupName));
  }, [permissions]);

  const totalAssigned = permissions.filter((p) => p.assigned).length;
  const totalPermissions = permissions.length;

  const togglePermission = (code: string) => {
    if (!canEditSelectedRole) return;
    setPermissions((prev) =>
      prev.map((perm) =>
        perm.code === code ? { ...perm, assigned: !perm.assigned } : perm
      )
    );
    setHasChanges(true);
  };

  const toggleGroup = (groupName: string) => {
    if (!canEditSelectedRole) return;
    setPermissions((prev) => {
      const groupItems = prev.filter((perm) => perm.groupName === groupName);
      const shouldAssignAll = groupItems.some((perm) => !perm.assigned);

      return prev.map((perm) =>
        perm.groupName === groupName
          ? { ...perm, assigned: shouldAssignAll }
          : perm
      );
    });
    setHasChanges(true);
  };

  const handleSave = () => {
    const payload = permissions.filter((p) => p.assigned).map((p) => p.code);

    savePermissions(
      { role, permissionCodes: payload },
      {
        onSuccess: (response) => {
          const assignedCodes =
            Array.isArray(response.data?.permissions) &&
            response.data.permissions.length > 0
              ? response.data.permissions
              : payload;
          setPermissions((prev) =>
            prev.map((perm) => ({
              ...perm,
              assigned: assignedCodes.includes(perm.code),
            }))
          );
          toast.success(
            response.message || `Đã cập nhật quyền cho role ${roleLabel}`
          );
          setHasChanges(false);
        },
        onError: (err) => {
          const message =
            (err as any)?.response?.data?.errorMessage ||
            (err as Error)?.message ||
            "Cập nhật quyền thất bại";
          toast.error(message);
        },
      }
    );
  };

  const handleRefresh = () => {
    refetch();
  };

  const renderContent = () => {
    if (error) {
      return (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-700">
            {(error as Error).message || "Không tải được dữ liệu quyền"}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={handleRefresh}
          >
            <RefreshCcw className="mr-2 h-4 w-4" />
            Thử lại
          </Button>
        </div>
      );
    }

    if (isLoading && !permissions.length) {
      return (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-lg border border-slate-200 bg-white shadow"
            />
          ))}
        </div>
      );
    }

    if (!permissions.length) {
      return (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-slate-600">
          Không có quyền nào cho role này
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {groupedPermissions.map((group) => {
          const hasAllInGroup = group.permissions.every(
            (perm) => perm.assigned
          );
          const hasSomeInGroup = group.permissions.some(
            (perm) => perm.assigned
          );

          return (
            <div
              key={group.groupName}
              className="overflow-hidden rounded-lg border border-slate-200 bg-white"
            >
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={
                      hasAllInGroup
                        ? true
                        : hasSomeInGroup
                        ? "indeterminate"
                        : false
                    }
                    onCheckedChange={() => toggleGroup(group.groupName)}
                    disabled={!canEditSelectedRole}
                    className="ring-1 ring-slate-200"
                  />
                  <h3 className="text-sm font-semibold text-slate-900">
                    {group.groupName}
                  </h3>
                </div>
                <Badge
                  variant={hasAllInGroup ? "default" : "secondary"}
                  className="text-xs"
                >
                  {group.permissions.filter((p) => p.assigned).length}/
                  {group.permissions.length}
                </Badge>
              </div>

              <div className="space-y-1.5 p-3">
                {group.permissions.map((permission) => (
                  <label
                    key={permission.code}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                      permission.assigned
                        ? "bg-green-50 text-green-900 hover:bg-green-100"
                        : "text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <Checkbox
                      checked={permission.assigned}
                      onCheckedChange={() => togglePermission(permission.code)}
                      disabled={!canEditSelectedRole}
                      className="ring-1 ring-slate-200"
                    />
                    <div className="flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{permission.name}</span>
                        <Badge
                          variant="outline"
                          className="text-[11px] font-normal"
                        >
                          {permission.code}
                        </Badge>
                      </div>
                      {permission.description && (
                        <p className="text-xs text-slate-500">
                          {permission.description}
                        </p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <PermissionGuard
      permission={Permission.EMPLOYEE_ROLE_ASSIGN}
      showAccessDenied
    >
      <div className="flex h-screen flex-col bg-slate-50">
        <div className="border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100">
                <Settings className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Thiết lập phân quyền
                </h1>
                <p className="text-sm text-slate-600">
                  {RoleLabels[selectedRole]}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => router.push(`/admin/role-assignment`)}
                className="self-start gap-2 bg-purple-600 text-white shadow-sm transition hover:bg-purple-700 focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2"
              >
                <Settings className="w-4 h-4" />
                Phân quyền
              </Button>
              <Button
                onClick={handleRefresh}
                variant="outline"
                size="sm"
                disabled={isFetching || isLoading}
              >
                {isFetching ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCcw className="mr-2 h-4 w-4" />
                )}
                Làm mới
              </Button>
              {hasChanges && canEditSelectedRole && (
                <Button
                  onClick={handleSave}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Lưu thay đổi
                </Button>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-2">
            {roles.map((role) => {
              const isSelected = role.id === selectedRole;
              return (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    "flex items-center gap-2 whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-medium transition-all",
                    isSelected
                      ? `${role.color} border-transparent text-white shadow-sm`
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  )}
                  disabled={isSaving}
                >
                  {role.label}
                  {/* <Badge
                    variant="secondary"
                    className={cn(
                      "text-xs",
                      isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600",
                    )}
                  >
                    ID {role.id}
                  </Badge> */}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="mx-auto max-w-7xl space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
                  <Shield className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {totalAssigned} / {totalPermissions} quyền được cấp
                  </p>
                  <p className="text-xs text-slate-500">
                    Chỉ tài khoản Admin mới chỉnh sửa; không cho chỉnh quyền
                    của role Admin
                  </p>
                </div>
              </div>
              <Badge
                variant="outline"
                className="border-blue-600 text-blue-600"
              >
                {totalPermissions
                  ? Math.round((totalAssigned / totalPermissions) * 100)
                  : 0}
                %
              </Badge>
            </div>

            {renderContent()}
          </div>
        </div>
      </div>
    </PermissionGuard>
  );
}
