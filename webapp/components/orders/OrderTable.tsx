"use client";

import { Fragment, useMemo } from "react";

import { Button } from "@/components/ui/button";
import { useOrderForm } from "@/contexts/order-form-context";
import type { OrderItem } from "@/contexts/reducer";
import { OrderItemType, OrderItemTypeLabel } from "@/lib/types/enum";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { Pencil, Trash2 } from "lucide-react";

const inlineEditButtonClass =
  "inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800";

export type OrderTableTechnicianOption = {
  id: number;
  full_name: string;
  position_name?: string;
};

type OrderItemRow = {
  key: string;
  name: string;
  note?: string;
  serviceTeamLabel: string;
  serviceTeamCount: number;
  consultantLabel: string;
  salesLabel: string;
  referralLabel: string;
  hasMultipleServiceEmployees: boolean;
  showAssignmentSummary: boolean;
  quantity: number;
  price: number;
  discount: number;
  lineTotal: number;
  itemIndex: number;
  item: OrderItem;
  technicianEditable: boolean;
  discountEditable: boolean;
};

export interface OrderTableProps {
  className?: string;
  isEditable?: boolean;
  technicians?: OrderTableTechnicianOption[];
  onEditItem?: (item: OrderItem) => void;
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

const parseIntegerInput = (value: string, fallback = 0) => {
  const normalized = value.replace(/[^\d]/g, "");
  if (!normalized) return fallback;
  return Number(normalized);
};

const getAssignedNames = ({
  names,
  fallbackName,
  ids,
  technicianNameMap,
}: {
  names?: string[];
  fallbackName?: string;
  ids?: number[];
  technicianNameMap: Map<number, string>;
}) => {
  const normalizedNames = (names ?? []).map((name) => name?.trim()).filter(Boolean) as string[];
  if (normalizedNames.length > 0) {
    return normalizedNames;
  }
  if (fallbackName?.trim()) {
    return [fallbackName.trim()];
  }
  const resolvedFromIds = (ids ?? [])
    .filter((id) => Number.isFinite(id) && id > 0)
    .map((id) => technicianNameMap.get(id) || `Nhân viên #${id}`);
  return resolvedFromIds;
};

export function OrderTable({
  className,
  isEditable = true,
  technicians = [],
  onEditItem,
}: OrderTableProps) {
  const { state, itemRemoveByIndex, itemUpdateByIndex } = useOrderForm();

  const technicianNameMap = useMemo(
    () => new Map(technicians.map((employee) => [employee.id, employee.full_name])),
    [technicians],
  );

  const rows = useMemo<OrderItemRow[]>(
    () =>
      state.items.map((item, itemIndex) => {
        const lineTotal = (item.price || 0) * (item.quantity || 0);
        const discount = getItemDiscount(item);
        const serviceTeamNames = getAssignedNames({
          names: item.serviceEmployeeNames,
          fallbackName: item.serviceEmployeeName,
          ids: Array.isArray(item.serviceEmployeeIds)
            ? item.serviceEmployeeIds
            : typeof item.serviceEmployeeId === "number"
              ? [item.serviceEmployeeId]
              : [],
          technicianNameMap,
        });

        return {
          key: `item-${item.id}-${item.type}-${itemIndex}`,
          name: item.name,
          note: [OrderItemTypeLabel[item.type], item.code ? `#${item.code}` : ""]
            .filter(Boolean)
            .join(" · "),
          serviceTeamLabel:
            serviceTeamNames.length > 0 ? serviceTeamNames.join(", ") : "Chưa chọn",
          serviceTeamCount: serviceTeamNames.length,
          consultantLabel: item.consultantName?.trim() || "Chưa chọn",
          salesLabel: item.salesName?.trim() || "Chưa chọn",
          referralLabel: item.referralName?.trim() || "Chưa chọn",
          hasMultipleServiceEmployees: serviceTeamNames.length > 1,
          showAssignmentSummary:
            item.type === OrderItemType.ServiceSession ||
            Boolean(
              item.serviceEmployeeName ||
              item.serviceEmployeeNames?.length ||
              item.consultantName ||
              item.salesName ||
              item.referralName,
            ),
          quantity: Math.max(1, Number(item.quantity || 1)),
          price: Math.max(0, Number(item.price || 0)),
          discount,
          lineTotal: Math.max(0, lineTotal - discount),
          itemIndex,
          item,
          technicianEditable: item.type === OrderItemType.ServiceSession,
          discountEditable: item.type !== OrderItemType.Voucher,
        };
      }),
    [state.items, technicianNameMap],
  );

  const handleQuantityChange = (row: OrderItemRow, value: string) => {
    const nextQuantity = Math.max(1, parseIntegerInput(value, 1));
    itemUpdateByIndex(row.itemIndex, { quantity: nextQuantity });
  };

  const handleDiscountChange = (row: OrderItemRow, value: string) => {
    const lineTotal = Math.max(0, (row.item.price || 0) * (row.item.quantity || 0));
    const nextDiscount = Math.min(parseIntegerInput(value, 0), lineTotal);

    itemUpdateByIndex(row.itemIndex, {
      discountAmount: nextDiscount > 0 ? nextDiscount : undefined,
      discountPercent: undefined,
    });
  };

  return (
    <div className={className}>
      {rows.length > 0 ? (
        <table className="w-full min-w-[900px] table-fixed border-collapse text-sm leading-5">
          <colgroup>
            <col className="w-auto" />
            <col className="w-[78px]" />
            <col className="w-[118px]" />
            <col className="w-[124px]" />
            <col className="w-[136px]" />
            <col className="w-[110px]" />
          </colgroup>

          <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur">
            <tr className="border-b border-slate-200/80 text-left text-xs font-semibold text-slate-500">
              <th className="px-2 py-1.5">Tên SP/Dịch vụ</th>
              <th className="px-2 py-1.5 text-center">SL</th>
              <th className="px-2 py-1.5 text-right">Giá</th>
              <th className="px-2 py-1.5 text-right">Giảm</th>
              <th className="px-2 py-1.5 text-right">Thành tiền</th>
              <th className="px-2 py-1.5 text-right">Thao tác</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => (
              <Fragment key={row.key}>
                <tr
                  className={
                    row.showAssignmentSummary
                      ? "align-top transition-colors hover:bg-slate-50/60"
                      : "border-b border-slate-100 align-top transition-colors hover:bg-slate-50/60"
                  }
                >
                  <td className="px-2 py-1.5">
                    <div className="text-[13px] font-medium leading-5 text-gray-900">
                      {row.name}
                    </div>
                    {row.note ? (
                      <div className="truncate text-[10.5px] leading-4 text-gray-500">
                        {row.note}
                      </div>
                    ) : null}
                  </td>

                  <td className="whitespace-nowrap px-2 py-1.5 text-center">
                    <input
                      type="number"
                      min={1}
                      value={row.quantity}
                      onChange={(event) => handleQuantityChange(row, event.target.value)}
                      disabled={!isEditable}
                      className="h-6 w-11 rounded-md border border-slate-200 bg-slate-50 px-1 text-center text-[13px] shadow-none outline-none [appearance:textfield] focus:border-slate-300 disabled:cursor-not-allowed disabled:bg-slate-50"
                    />
                  </td>

                  <td className="whitespace-nowrap px-2 py-1.5 text-right text-[13px] text-slate-700">
                    {formatCurrencyVND(row.price)}
                  </td>

                  <td className="whitespace-nowrap px-2 py-1.5 text-right">
                    {row.discountEditable ? (
                      <input
                        type="text"
                        value={row.discount || ""}
                        onChange={(event) => handleDiscountChange(row, event.target.value)}
                        disabled={!isEditable}
                        className="h-6 w-16 rounded-md border border-amber-100 bg-amber-50/80 px-1.5 text-right text-[11px] text-amber-900 shadow-none outline-none focus:border-amber-200 disabled:cursor-not-allowed disabled:bg-amber-50/60"
                        placeholder="0 đ"
                      />
                    ) : (
                      <input
                        type="text"
                        value="0"
                        readOnly
                        disabled
                        className="h-6 w-16 rounded-md border border-slate-200 bg-slate-50 px-1.5 text-right text-[11px] text-slate-400"
                      />
                    )}
                  </td>

                  <td className="whitespace-nowrap px-2 py-1.5 text-right text-[13px] font-semibold text-slate-900">
                    {formatCurrencyVND(row.lineTotal)}
                  </td>

                  <td className="whitespace-nowrap px-2 py-1.5">
                    <div className="flex items-center justify-end gap-1.5">
                      {onEditItem && isEditable ? (
                        <button
                          type="button"
                          onClick={() => onEditItem(row.item)}
                          className={inlineEditButtonClass}
                          aria-label={`Sửa ${row.name}`}
                        >
                          <Pencil className="h-3 w-3" />
                          Sửa
                        </button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => itemRemoveByIndex(row.itemIndex)}
                        disabled={!isEditable}
                        className="h-6 w-6 rounded-md text-gray-400 shadow-none hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Xóa ${row.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>

                {row.showAssignmentSummary ? (
                  <tr className="border-b border-slate-100 transition-colors hover:bg-slate-50/60">
                    <td colSpan={6} className="px-2 pb-1.5 pt-0">
                      <div className="flex flex-wrap items-start gap-1.5 text-[10px] leading-4">
                        {row.technicianEditable ? (
                          <div
                            className="inline-flex items-start gap-1 rounded-md border border-emerald-100 bg-emerald-50 px-1.5 py-0.5 text-emerald-800"
                            title={`Phục vụ: ${row.serviceTeamLabel}`}
                          >
                            <span className="shrink-0 font-semibold text-emerald-600">PV</span>
                            <span className="whitespace-normal break-words font-medium">
                              {row.serviceTeamLabel}
                            </span>
                            {row.serviceTeamCount > 1 ? (
                              <span className="shrink-0 rounded-full bg-emerald-100 px-1 text-[9px] leading-4 text-emerald-700">
                                {row.serviceTeamCount}
                              </span>
                            ) : null}
                          </div>
                        ) : null}

                        <div
                          className="inline-flex items-start gap-1 rounded-md bg-sky-50 px-1.5 py-0.5 text-sky-800"
                          title={`Tư vấn: ${row.consultantLabel}`}
                        >
                          <span className="shrink-0 font-semibold text-sky-600">TV</span>
                          <span className="whitespace-normal break-words font-medium">
                            {row.consultantLabel}
                          </span>
                        </div>
                        <div
                          className="inline-flex items-start gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-800"
                          title={`Bán hàng: ${row.salesLabel}`}
                        >
                          <span className="shrink-0 font-semibold text-amber-600">BH</span>
                          <span className="whitespace-normal break-words font-medium">
                            {row.salesLabel}
                          </span>
                        </div>
                        <div
                          className="inline-flex items-start gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-rose-800"
                          title={`Giới thiệu: ${row.referralLabel}`}
                        >
                          <span className="shrink-0 font-semibold text-rose-600">GT</span>
                          <span className="whitespace-normal break-words font-medium">
                            {row.referralLabel}
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex h-full min-h-[180px] flex-col items-center justify-center bg-gradient-to-b from-slate-50/70 to-white px-4 text-center">
          <div className="text-sm font-medium text-slate-800">
            Chưa có dòng dữ liệu nào trong đơn hàng
          </div>
          <div className="mt-1 text-sm text-slate-500">
            Thêm sản phẩm hoặc dịch vụ để bắt đầu thao tác.
          </div>
        </div>
      )}
    </div>
  );
}
