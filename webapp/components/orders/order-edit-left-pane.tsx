"use client";

import { useMemo, useState } from "react";

import { useOrderForm } from "@/contexts/order-form-context";
import type { OrderItem } from "@/contexts/reducer";
import { EmployeeStatus, OrderItemType, OrderItemTypeLabel } from "@/lib/types/enum";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import { useGetListEmployee } from "@/queries/employee";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, TicketPercent } from "lucide-react";

const UNASSIGNED_TECHNICIAN = "__unassigned__";

export interface OrderEditLeftPaneProps {
  className?: string;
  isEditable?: boolean;
  onAddItem?: () => void;
  onManageVouchers?: () => void;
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

const parseCurrencyInput = (value: string) => {
  const normalized = value.replace(/[^\d]/g, "");
  if (!normalized) return 0;
  return Number(normalized);
};

const formatDiscountPercent = (percent: number) => {
  const rounded = Math.round(percent * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
};

export function OrderEditLeftPane({
  className,
  isEditable = true,
  onAddItem,
  onManageVouchers,
}: OrderEditLeftPaneProps) {
  const { state, orderPatch, itemRemoveByIndex, itemUpdateByIndex } = useOrderForm();

  const [editingDiscountIndex, setEditingDiscountIndex] = useState<number | null>(null);
  const [discountDraft, setDiscountDraft] = useState("");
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

  const voucherCount =
    state.voucher_infor.money.length +
    state.voucher_infor.times.length +
    state.voucher_infor.combo.length;

  const voucherSummary = voucherCount
    ? `${voucherCount} thẻ/liệu trình đang áp dụng`
    : "Chưa áp dụng thẻ liệu trình";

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

  const openDiscountEditor = (itemIndex: number, item: OrderItem) => {
    if (!isEditable) return;

    setEditingDiscountIndex(itemIndex);
    setDiscountDraft(String(getItemDiscount(item) || ""));
  };

  const commitDiscount = (itemIndex: number, item: OrderItem) => {
    const lineTotal = (item.price || 0) * (item.quantity || 0);
    const nextDiscount = Math.min(parseCurrencyInput(discountDraft), lineTotal);

    itemUpdateByIndex(itemIndex, {
      discountAmount: nextDiscount > 0 ? nextDiscount : undefined,
      discountPercent: undefined,
    });

    setEditingDiscountIndex(null);
    setDiscountDraft("");
  };

  const cancelDiscountEditor = () => {
    setEditingDiscountIndex(null);
    setDiscountDraft("");
  };

  return (
    <div className={cn("w-[65%] flex flex-col border-r border-gray-200 bg-white", className)}>
      <div className="shrink-0 border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-400">
              Danh sách sản phẩm / dịch vụ
            </div>
            <div className="mt-1 text-sm text-gray-600">
              Bảng thao tác nhanh, chỉnh trực tiếp trên từng dòng.
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddItem}
            disabled={!isEditable}
            className="h-9 rounded-md border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            <Plus className="h-4 w-4" />
            Thêm SP/DV
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {state.items.length > 0 ? (
          <table className="w-full table-fixed border-collapse">
            <colgroup>
              <col className="w-[38%]" />
              <col className="w-[10%]" />
              <col className="w-[14%]" />
              <col className="w-[14%]" />
              <col className="w-[16%]" />
              <col className="w-[8%]" />
            </colgroup>

            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-gray-200 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
                <th className="px-2 py-2">Tên SP/DV</th>
                <th className="px-2 py-2 text-center">SL</th>
                <th className="px-2 py-2 text-right">Đơn giá</th>
                <th className="px-2 py-2 text-right">Giảm giá</th>
                <th className="px-2 py-2 text-right">Thành tiền</th>
                <th className="px-2 py-2 text-right">Xóa</th>
              </tr>
            </thead>

            <tbody>
              {state.items.map((item, itemIndex) => {
                const lineTotal = (item.price || 0) * (item.quantity || 0);
                const discountValue = getItemDiscount(item);
                const finalLineTotal = Math.max(0, lineTotal - discountValue);
                const technicianId = getDisplayTechnicianId(item);

                return (
                  <tr
                    key={`${item.id}-${itemIndex}`}
                    className="border-b border-gray-100 align-top"
                  >
                    <td className="px-2 py-2 text-sm">
                      <div className="min-w-0">
                        <div className="truncate font-medium text-gray-900">{item.name}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-gray-400">
                          <span>{OrderItemTypeLabel[item.type] ?? "Khác"}</span>
                          {item.code ? <span>#{item.code}</span> : null}
                        </div>

                        {isServiceItem(item) ? (
                          <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                            <span className="shrink-0">Nhân viên phục vụ</span>
                            <Select
                              value={typeof technicianId === "number" ? String(technicianId) : undefined}
                              onValueChange={(value) => handleTechnicianChange(itemIndex, value)}
                              disabled={!isEditable || employeesQuery.isLoading || !shouldLoadEmployees}
                            >
                              <SelectTrigger className="h-7 w-[200px] border-gray-200 bg-gray-50 px-2 text-xs text-gray-500 shadow-none">
                                <SelectValue
                                  placeholder={
                                    !shouldLoadEmployees
                                      ? "Đang tải chi nhánh..."
                                      : employeesQuery.isLoading
                                        ? "Đang tải..."
                                        : "Chọn nhân viên phục vụ"
                                  }
                                />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={UNASSIGNED_TECHNICIAN}>
                                  Bỏ chọn nhân viên
                                </SelectItem>
                                {employees.map((employee) => (
                                  <SelectItem key={employee.id} value={String(employee.id)}>
                                    <div className="flex items-center gap-2">
                                      <span>{employee.full_name}</span>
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
                    </td>

                    <td className="px-2 py-2 text-center text-sm font-medium text-gray-700">
                      {item.quantity}
                    </td>

                    <td className="px-2 py-2 text-right text-sm text-gray-700">
                      {formatCurrencyVND(item.price || 0)}
                    </td>

                    <td className="px-2 py-2 text-right text-sm">
                      {editingDiscountIndex === itemIndex ? (
                        <Input
                          autoFocus
                          inputMode="numeric"
                          value={discountDraft}
                          onChange={(event) =>
                            setDiscountDraft(event.target.value.replace(/[^\d]/g, ""))
                          }
                          onBlur={() => commitDiscount(itemIndex, item)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              commitDiscount(itemIndex, item);
                            }

                            if (event.key === "Escape") {
                              cancelDiscountEditor();
                            }
                          }}
                          className="ml-auto h-8 w-[110px] border-gray-200 px-2 text-right text-sm"
                          placeholder="0"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => openDiscountEditor(itemIndex, item)}
                          disabled={!isEditable}
                          className={cn(
                            "inline-flex min-h-8 min-w-[110px] flex-col items-end justify-center rounded-md px-2 text-right text-sm transition-colors",
                            discountValue > 0 ? "text-rose-600" : "text-gray-400",
                            isEditable && "hover:bg-gray-50",
                          )}
                        >
                          <span>
                            {discountValue > 0
                              ? `- ${formatCurrencyVND(discountValue)}`
                              : "Nhập giảm giá"}
                          </span>
                          {discountValue > 0 && (
                            <span className="text-[10px] font-medium text-rose-500">
                              (
                              {formatDiscountPercent(
                                (discountValue /
                                  Math.max(1, (item.price || 0) * (item.quantity || 0))) *
                                  100,
                              )}
                              )
                            </span>
                          )}
                        </button>
                      )}
                    </td>

                    <td className="px-2 py-2 text-right text-sm font-semibold text-gray-900">
                      {formatCurrencyVND(finalLineTotal)}
                    </td>

                    <td className="px-2 py-2 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => itemRemoveByIndex(itemIndex)}
                        disabled={!isEditable}
                        className="ml-auto h-8 w-8 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Xóa ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center border border-dashed border-gray-200 text-center">
            <div className="text-sm font-medium text-gray-800">
              Chưa có sản phẩm hoặc dịch vụ trong đơn
            </div>
            <div className="mt-1 text-sm text-gray-500">
              Thêm item để bắt đầu chỉnh sửa đơn hàng.
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAddItem}
              disabled={!isEditable}
              className="mt-4 h-9 rounded-md border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <Plus className="h-4 w-4" />
              Thêm SP/DV
            </Button>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-gray-200 bg-white p-4">
        <div className="grid grid-cols-[260px_minmax(0,1fr)] gap-3">
          <button
            type="button"
            onClick={onManageVouchers}
            disabled={!isEditable}
            className="flex h-10 items-center gap-3 rounded-md border border-gray-200 px-3 text-left transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <TicketPercent className="h-4 w-4 text-gray-400" />
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-[0.08em] text-gray-400">
                Thẻ dịch vụ
              </div>
              <div className="truncate text-sm text-gray-700">{voucherSummary}</div>
            </div>
          </button>

          <Input
            value={state.order.note || ""}
            onChange={(event) => orderPatch({ note: event.target.value })}
            placeholder="Ghi chú đơn hàng"
            disabled={!isEditable}
            className="h-10 rounded-md border-gray-200 bg-white px-3 text-sm shadow-none"
          />
        </div>
      </div>
    </div>
  );
}
