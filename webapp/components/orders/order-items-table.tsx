"use client";

import { useMemo } from "react";

import { useOrderForm } from "@/contexts/order-form-context";
import type { OrderItem } from "@/contexts/reducer";
import { EmployeeStatus, OrderItemType, OrderItemTypeLabel } from "@/lib/types/enum";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import { useGetListEmployee } from "@/queries/employee";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trash2 } from "lucide-react";

const UNASSIGNED_TECHNICIAN = "__unassigned__";

export interface OrderItemsTableProps {
  className?: string;
  isEditable?: boolean;
  onAddItem?: () => void;
}

const getItemDiscount = (item: OrderItem) => {
  const lineTotal = (item.price || 0) * (item.quantity || 0);

  if (typeof item.discountAmount === "number") {
    return item.discountAmount;
  }

  if (typeof item.discountPercent === "number") {
    return Math.round((lineTotal * item.discountPercent) / 100);
  }

  return 0;
};

const formatDiscountPercent = (percent: number) => {
  const rounded = Math.round(percent * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
};

const getDisplayTechnicianId = (item: OrderItem) => {
  const firstAssignedId = item.serviceEmployeeIds?.find((employeeId) => employeeId > 0);

  if (typeof firstAssignedId === "number") {
    return firstAssignedId;
  }

  return typeof item.serviceEmployeeId === "number" && item.serviceEmployeeId > 0
    ? item.serviceEmployeeId
    : undefined;
};

const isServiceItem = (item: OrderItem) => item.type === OrderItemType.ServiceSession;

export function OrderItemsTable({
  className,
  isEditable = true,
  onAddItem,
}: OrderItemsTableProps) {
  const { state, itemRemoveByIndex, itemUpdateByIndex } = useOrderForm();
  const shouldLoadEmployees = state.branch_id > 0;

  const employeesQuery = useGetListEmployee({
    employee_status: EmployeeStatus.Working,
    is_active: true,
    page_size: 50,
    ...(shouldLoadEmployees ? { branch_ids: [state.branch_id] } : {}),
  }, {
    enabled: shouldLoadEmployees,
  });

  const employees = useMemo(() => {
    const pages = Array.isArray(employeesQuery.data?.pages)
      ? employeesQuery.data.pages
      : [];
    const employeeMap = new Map<
      number,
      {
        id: number;
        full_name: string;
        position_name: string;
      }
    >();

    pages.forEach((page) => {
      const pageItems = Array.isArray(page?.items) ? page.items : [];

      pageItems.forEach((employee) => {
        employeeMap.set(employee.id, {
          id: employee.id,
          full_name: employee.full_name,
          position_name: employee.position_name,
        });
      });
    });

    return Array.from(employeeMap.values()).sort((left, right) =>
      left.full_name.localeCompare(right.full_name, "vi"),
    );
  }, [employeesQuery.data]);

  const handleTechnicianChange = (itemIndex: number, value: string) => {
    if (value === UNASSIGNED_TECHNICIAN) {
      itemUpdateByIndex(itemIndex, {
        serviceEmployeeId: undefined,
        serviceEmployeeIds: undefined,
        serviceEmployeeName: undefined,
        serviceEmployeeNames: undefined,
      });
      return;
    }

    const technicianId = Number(value);
    const technician = employees.find((employee) => employee.id === technicianId);

    if (!Number.isFinite(technicianId) || !technician) {
      return;
    }

    itemUpdateByIndex(itemIndex, {
      serviceEmployeeId: technician.id,
      serviceEmployeeIds: [technician.id],
      serviceEmployeeName: technician.full_name,
      serviceEmployeeNames: [technician.full_name],
    });
  };

  return (
    <Card className={cn("gap-0 border-gray-200 bg-white shadow-sm", className)}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-gray-100 px-5 py-4">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold text-gray-900">
            Sản phẩm / Dịch vụ
          </CardTitle>
          <p className="text-sm text-gray-500">
            Danh sách thao tác nhanh theo kiểu POS, không cần mở rộng từng mục.
          </p>
        </div>

        <Badge
          variant="secondary"
          className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600"
        >
          {state.items.length} mục
        </Badge>
      </CardHeader>

      <CardContent className="px-0">
        {state.items.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-gray-100 bg-gray-50/80 hover:bg-gray-50/80">
                <TableHead className="px-5 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-gray-500">
                  Tên SP/DV
                </TableHead>
                <TableHead className="w-[120px] px-4 py-3 text-center text-xs font-semibold uppercase tracking-[0.08em] text-gray-500">
                  Số lượng
                </TableHead>
                <TableHead className="w-[160px] px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.08em] text-gray-500">
                  Đơn giá
                </TableHead>
                <TableHead className="w-[180px] px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.08em] text-gray-500">
                  Thành tiền
                </TableHead>
                <TableHead className="w-[92px] px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.08em] text-gray-500">
                  Thao tác
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {state.items.map((item, itemIndex) => {
                const lineTotal = (item.price || 0) * (item.quantity || 0);
                const discountValue = getItemDiscount(item);
                const finalLineTotal = Math.max(0, lineTotal - discountValue);
                const discountPercentValue =
                  typeof item.discountPercent === "number" && item.discountPercent > 0
                    ? item.discountPercent
                    : lineTotal > 0 && discountValue > 0
                      ? (discountValue / lineTotal) * 100
                      : 0;
                const technicianId = getDisplayTechnicianId(item);
                const hasTechnician = typeof technicianId === "number";

                return (
                  <TableRow
                    key={`${item.id}-${itemIndex}`}
                    className="border-b border-gray-100 align-top hover:bg-gray-50/50"
                  >
                    <TableCell className="px-5 py-4 align-top whitespace-normal">
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <div className="text-sm font-semibold text-gray-900">
                            {item.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                            <Badge
                              variant="outline"
                              className="rounded-full border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-600"
                            >
                              {OrderItemTypeLabel[item.type] ?? "Mục khác"}
                            </Badge>
                            {item.code ? (
                              <span className="font-medium text-gray-400">#{item.code}</span>
                            ) : null}
                          </div>
                        </div>

                        {isServiceItem(item) ? (
                          <div className="max-w-xs space-y-1">
                            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-400">
                              Kỹ thuật viên
                            </div>
                            <Select
                              value={hasTechnician ? String(technicianId) : undefined}
                              onValueChange={(value) => handleTechnicianChange(itemIndex, value)}
                              disabled={!isEditable || employeesQuery.isLoading || !shouldLoadEmployees}
                            >
                              <SelectTrigger className="h-9 w-full border-gray-200 bg-white text-left text-sm shadow-none">
                                <SelectValue
                                  placeholder={
                                    !shouldLoadEmployees
                                      ? "Đang tải chi nhánh..."
                                      : employeesQuery.isLoading
                                        ? "Đang tải nhân viên..."
                                        : "Chọn nhân viên phục vụ"
                                  }
                                />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={UNASSIGNED_TECHNICIAN}>
                                  Bỏ chọn kỹ thuật viên
                                </SelectItem>
                                {employees.map((employee) => (
                                  <SelectItem key={employee.id} value={String(employee.id)}>
                                    <div className="flex min-w-0 items-center gap-2">
                                      <span className="truncate">{employee.full_name}</span>
                                      <span className="text-xs text-gray-400">
                                        {employee.position_name}
                                      </span>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ) : null}
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-4 text-center align-top text-sm font-semibold text-gray-700">
                      {item.quantity}
                    </TableCell>

                    <TableCell className="px-4 py-4 text-right align-top text-sm text-gray-700">
                      {formatCurrencyVND(item.price || 0)}
                    </TableCell>

                    <TableCell className="px-4 py-4 text-right align-top">
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-gray-900">
                          {formatCurrencyVND(finalLineTotal)}
                        </div>
                        {discountValue > 0 ? (
                          <div className="text-xs text-rose-500">
                            Giảm {formatCurrencyVND(discountValue)} ({formatDiscountPercent(discountPercentValue)})
                          </div>
                        ) : null}
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-4 text-right align-top">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="ml-auto h-9 w-9 rounded-full text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                        onClick={() => itemRemoveByIndex(itemIndex)}
                        disabled={!isEditable}
                        aria-label={`Xóa ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="px-5 py-12 text-center">
            <div className="text-sm font-medium text-gray-900">
              Chưa có sản phẩm hoặc dịch vụ nào
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Thêm item để bắt đầu cập nhật đơn hàng.
            </p>
          </div>
        )}

        <div className="border-t border-gray-100 p-4">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full border-dashed border-gray-300 bg-gray-50 text-sm font-semibold text-gray-700 hover:border-gray-400 hover:bg-gray-100"
            onClick={onAddItem}
            disabled={!isEditable}
          >
            + Thêm Sản phẩm/Dịch vụ
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
