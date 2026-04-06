"use client";

import { useDeferredValue, useMemo, useState } from "react";

import {
  OrderTable,
  type OrderTableTechnicianOption,
} from "@/components/orders/OrderTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useOrderForm } from "@/contexts/order-form-context";
import type { OrderItem, VoucherUsageEntry, VoucherUsageItem } from "@/contexts/reducer";
import type { IProductListItem } from "@/lib/api/product";
import type { IServiceListItem } from "@/lib/api/service";
import { EmployeeStatus, OrderItemType } from "@/lib/types/enum";
import { cn } from "@/lib/utils";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { useGetListEmployee } from "@/queries/employee";
import { useGetListProduct } from "@/queries/product";
import { useGetServiceList } from "@/queries/service";
import { PackagePlus, Pencil, Search, Trash2 } from "lucide-react";

type CatalogEntry = {
  id: number;
  code?: string;
  name: string;
  price: number;
  subtitle?: string;
  type: OrderItemType;
  kind: "service" | "product";
  raw: IServiceListItem | IProductListItem;
};

type VoucherUsageRow = {
  key: string;
  cardName: string;
  serviceName?: string;
  technicianNames: string[];
  technicianCount: number;
  quantity: number;
  kind: "times" | "combo";
  entryIndex: number;
  usageIndex: number;
};

export interface OrderEditPosLeftPaneProps {
  className?: string;
  isEditable?: boolean;
  onOpenCatalog?: () => void;
  onSelectService?: (service: IServiceListItem) => void;
  onSelectProduct?: (product: IProductListItem) => void;
  onEditItem?: (item: OrderItem) => void;
  onEditVoucherUsage?: (
    kind: "times" | "combo",
    entryIndex: number,
    usageIndex?: number,
  ) => void;
  onOpenServiceCards?: () => void;
}

const normalizeCatalogEntries = <T extends { id: number }>(
  pages: Array<{ items?: T[] }> | undefined,
) => {
  if (!Array.isArray(pages)) return [];
  return pages.flatMap((page) => (Array.isArray(page?.items) ? page.items : []));
};

const parseIntegerDraft = (value: string | number) => {
  const normalized = String(value ?? "").replace(/[^\d]/g, "");
  return normalized ? Number(normalized) : 0;
};

const getAssignedNames = (
  names?: string[],
  fallbackName?: string,
  ids?: number[],
  employeeNameById?: Map<number, string>,
) => {
  const normalizedNames = (names ?? []).map((name) => name?.trim()).filter(Boolean) as string[];
  if (normalizedNames.length > 0) {
    return normalizedNames;
  }
  if (fallbackName?.trim()) {
    return [fallbackName.trim()];
  }
  const resolvedFromIds = (ids ?? [])
    .filter((id) => Number.isFinite(id) && id > 0)
    .map((id) => employeeNameById?.get(id) || `Nhân viên #${id}`);
  return resolvedFromIds;
};

const buildVoucherRows = (
  kind: "times" | "combo",
  entries: VoucherUsageEntry[],
  employeeNameById?: Map<number, string>,
): VoucherUsageRow[] =>
  entries.flatMap((entry, entryIndex) => {
    const usageItems = Array.isArray(entry.usage_items) ? entry.usage_items : [];

    return usageItems.map((usageItem, usageIndex) => {
      const technicianNames = getAssignedNames(
        usageItem.service_employee_names,
        usageItem.service_employee_name,
        Array.isArray(usageItem.service_employee_ids)
          ? usageItem.service_employee_ids
          : typeof usageItem.service_employee_id === "number"
            ? [usageItem.service_employee_id]
            : [],
        employeeNameById,
      );

      return {
        key: `${kind}-${entry.customer_voucher_id || entryIndex}-${usageIndex}`,
        cardName:
          entry.voucher_name ||
          (kind === "times" ? "Thẻ liệu trình" : "Thẻ combo"),
        serviceName: usageItem.service_name,
        technicianNames,
        technicianCount: technicianNames.length,
        quantity: Math.max(1, Number(usageItem.qty || 1)),
        kind,
        entryIndex,
        usageIndex,
      };
    });
  });

const inlineEditButtonClass =
  "inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50";

export function OrderEditPosLeftPane({
  className,
  isEditable = true,
  onOpenCatalog,
  onSelectService,
  onSelectProduct,
  onEditItem,
  onEditVoucherUsage,
  onOpenServiceCards,
}: OrderEditPosLeftPaneProps) {
  const { state, itemAdd, itemUpdateByIndex, orderPatch, voucherInforPatch } =
    useOrderForm();

  const [searchKeyword, setSearchKeyword] = useState("");

  const deferredSearchKeyword = useDeferredValue(searchKeyword.trim());
  const canSearchCatalog = deferredSearchKeyword.length >= 2;

  const serviceQuery = useGetServiceList(
    {
      page_size: 6,
      text_search: deferredSearchKeyword,
    },
    {
      enabled: canSearchCatalog,
    },
  );

  const productQuery = useGetListProduct(
    {
      is_active: true,
      page_size: 6,
      text_search: deferredSearchKeyword,
      ...(state.branch_id > 0 ? { branch_id: state.branch_id } : {}),
    },
    {
      enabled: canSearchCatalog,
    },
  );

  const employeesQuery = useGetListEmployee(
    {
      employee_status: EmployeeStatus.Working,
      is_active: true,
      page_size: 50,
    },
    {
      enabled: true,
    },
  );

  const technicians = useMemo<OrderTableTechnicianOption[]>(() => {
    const pages = Array.isArray(employeesQuery.data?.pages)
      ? employeesQuery.data.pages
      : [];
    const employeeMap = new Map<number, OrderTableTechnicianOption>();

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

    state.items.forEach((item) => {
      const assignedIds = Array.isArray(item.serviceEmployeeIds)
        ? item.serviceEmployeeIds
        : typeof item.serviceEmployeeId === "number"
          ? [item.serviceEmployeeId]
          : [];
      const assignedNames = Array.isArray(item.serviceEmployeeNames)
        ? item.serviceEmployeeNames
        : item.serviceEmployeeName
          ? [item.serviceEmployeeName]
          : [];

      assignedIds.forEach((id, index) => {
        if (!employeeMap.has(id) && Number.isFinite(id) && id > 0) {
          employeeMap.set(id, {
            id,
            full_name: assignedNames[index] || assignedNames[0] || `Nhân viên #${id}`,
            position_name: "",
          });
        }
      });
    });

    [...(state.voucher_infor.times || []), ...(state.voucher_infor.combo || [])].forEach(
      (entry) => {
        (entry.usage_items || []).forEach((usageItem) => {
          const assignedIds = Array.isArray(usageItem.service_employee_ids)
            ? usageItem.service_employee_ids
            : typeof usageItem.service_employee_id === "number"
              ? [usageItem.service_employee_id]
              : [];
          const assignedNames = Array.isArray(usageItem.service_employee_names)
            ? usageItem.service_employee_names
            : usageItem.service_employee_name
              ? [usageItem.service_employee_name]
              : [];

          assignedIds.forEach((id, index) => {
            if (!employeeMap.has(id) && Number.isFinite(id) && id > 0) {
              employeeMap.set(id, {
                id,
                full_name: assignedNames[index] || assignedNames[0] || `Nhân viên #${id}`,
                position_name: "",
              });
            }
          });
        });
      },
    );

    return Array.from(employeeMap.values()).sort((left, right) =>
      left.full_name.localeCompare(right.full_name, "vi"),
    );
  }, [employeesQuery.data, state.items, state.voucher_infor.combo, state.voucher_infor.times]);

  const catalogEntries = useMemo(() => {
    const services = normalizeCatalogEntries<IServiceListItem>(serviceQuery.data?.pages).map(
      (service) => ({
        id: service.id,
        code: service.code,
        name: service.name,
        price: Number(service.sell_price || 0),
        subtitle: service.service_type_name || "Dịch vụ",
        type: OrderItemType.ServiceSession,
        kind: "service" as const,
        raw: service,
      }),
    );

    const products = normalizeCatalogEntries<IProductListItem>(productQuery.data?.pages).map(
      (product) => ({
        id: product.id,
        code: product.product_code,
        name: product.product_name,
        price: Number(product.sell_price || 0),
        subtitle: product.brand_name || product.category || "Sản phẩm",
        type: OrderItemType.Product,
        kind: "product" as const,
        raw: product,
      }),
    );

    return [...services, ...products].slice(0, 8);
  }, [productQuery.data?.pages, serviceQuery.data?.pages]);

  const voucherUsageRows = useMemo(
    () => [
      ...buildVoucherRows(
        "times",
        state.voucher_infor.times || [],
        new Map(technicians.map((employee) => [employee.id, employee.full_name])),
      ),
      ...buildVoucherRows(
        "combo",
        state.voucher_infor.combo || [],
        new Map(technicians.map((employee) => [employee.id, employee.full_name])),
      ),
    ],
    [state.voucher_infor.combo, state.voucher_infor.times, technicians],
  );

  const rowCount = state.items.length + voucherUsageRows.length;

  const addCatalogEntry = (entry: CatalogEntry) => {
    if (entry.kind === "service" && onSelectService) {
      onSelectService(entry.raw as IServiceListItem);
      return;
    }

    if (entry.kind === "product" && onSelectProduct) {
      onSelectProduct(entry.raw as IProductListItem);
      return;
    }

    const existingIndex = state.items.findIndex(
      (item) => item.id === entry.id && item.type === entry.type,
    );

    if (existingIndex >= 0) {
      const currentItem = state.items[existingIndex];
      itemUpdateByIndex(existingIndex, {
        quantity: Math.max(1, Number(currentItem.quantity || 0) + 1),
      });
      return;
    }

    itemAdd({
      id: entry.id,
      name: entry.name,
      code: entry.code,
      price: entry.price,
      quantity: 1,
      type: entry.type,
    });
  };

  const patchVoucherEntries = (
    kind: "times" | "combo",
    entries: VoucherUsageEntry[],
  ) => {
    if (kind === "times") {
      voucherInforPatch({ times: entries });
      return;
    }

    voucherInforPatch({ combo: entries });
  };

  const updateVoucherUsageItem = (
    kind: "times" | "combo",
    entryIndex: number,
    usageIndex: number,
    updater: (current: VoucherUsageItem) => VoucherUsageItem,
  ) => {
    const sourceEntries = state.voucher_infor[kind] || [];
    const nextEntries = sourceEntries.slice();
    const entry = nextEntries[entryIndex];

    if (!entry) return;

    const usageItems = Array.isArray(entry.usage_items)
      ? entry.usage_items.slice()
      : [];
    const currentUsageItem = usageItems[usageIndex];

    if (!currentUsageItem) return;

    usageItems[usageIndex] = updater(currentUsageItem);
    nextEntries[entryIndex] = {
      ...entry,
      usage_items: usageItems,
    };

    patchVoucherEntries(kind, nextEntries);
  };

  const removeVoucherUsageItem = (
    kind: "times" | "combo",
    entryIndex: number,
    usageIndex: number,
  ) => {
    const sourceEntries = state.voucher_infor[kind] || [];
    const nextEntries = sourceEntries.slice();
    const entry = nextEntries[entryIndex];

    if (!entry) return;

    const usageItems = Array.isArray(entry.usage_items)
      ? entry.usage_items.filter((_, index) => index !== usageIndex)
      : [];

    if (usageItems.length === 0) {
      nextEntries.splice(entryIndex, 1);
    } else {
      nextEntries[entryIndex] = {
        ...entry,
        usage_items: usageItems,
      };
    }

    patchVoucherEntries(kind, nextEntries);
  };

  const handleVoucherQuantityChange = (row: VoucherUsageRow, value: string) => {
    const nextQuantity = Math.max(1, parseIntegerDraft(value) || 1);

    updateVoucherUsageItem(
      row.kind,
      row.entryIndex,
      row.usageIndex,
      (currentUsageItem) => ({
        ...currentUsageItem,
        qty: nextQuantity,
      }),
    );
  };

  const isSearching = serviceQuery.isFetching || productQuery.isFetching;

  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        className,
      )}
    >
      <div className="shrink-0 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-sky-50/40 px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-[320px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <Input
              value={searchKeyword}
              onChange={(event) => setSearchKeyword(event.target.value)}
              placeholder="Tìm nhanh sản phẩm hoặc dịch vụ để thêm vào đơn"
              disabled={!isEditable}
              className="h-8 rounded-lg border-slate-200 bg-white/90 pl-8 text-sm shadow-none focus-visible:border-sky-300 focus-visible:ring-0"
            />
          </div>

          {onOpenCatalog ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenCatalog}
              disabled={!isEditable}
              className="h-8 shrink-0 border-slate-200 bg-white px-2.5 text-sm text-slate-700 hover:bg-slate-50 focus-visible:ring-0"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Thêm
            </Button>
          ) : null}

          <div className="hidden min-w-[110px] rounded-full bg-sky-50 px-2 py-1 text-right text-[11px] font-semibold text-sky-700 2xl:block">
            {rowCount} dòng dữ liệu
          </div>
        </div>

        <div className="mt-1.5">
          {canSearchCatalog ? (
            <div className="max-h-24 space-y-1 overflow-y-auto pr-1">
              {catalogEntries.length > 0 ? (
                catalogEntries.map((entry) => (
                  <button
                    key={`${entry.type}-${entry.id}`}
                    type="button"
                    onClick={() => addCatalogEntry(entry)}
                    disabled={!isEditable}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-gray-900">
                          {entry.name}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                            entry.type === OrderItemType.ServiceSession
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700",
                          )}
                        >
                          {entry.type === OrderItemType.ServiceSession ? "Dịch vụ" : "Sản phẩm"}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                        <span className="truncate">{entry.subtitle}</span>
                        {entry.code ? <span>#{entry.code}</span> : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900">
                        {formatCurrencyVND(entry.price)}
                      </span>
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 items-center justify-center rounded-md border",
                          entry.type === OrderItemType.ServiceSession
                            ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                            : "border-amber-100 bg-amber-50 text-amber-700",
                        )}
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                ))
              ) : (
                <div className="rounded-lg border border-dashed border-gray-200 px-2 py-1.5 text-sm text-gray-500">
                  {isSearching ? "Đang tìm món..." : "Không tìm thấy sản phẩm hoặc dịch vụ phù hợp."}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-gray-400">
              Gõ ít nhất 2 ký tự để tìm và thêm món trực tiếp, không cần mở modal.
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-3 pt-2.5">
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="overflow-x-auto">
            <OrderTable
              isEditable={isEditable}
              technicians={technicians}
              onEditItem={onEditItem}
            />
          </div>
        </div>

        <section className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/50 px-3 py-2.5">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Thẻ dịch vụ sử dụng
            </div>
            {isEditable && state.customer.id > 0 && onOpenServiceCards ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={onOpenServiceCards}
                className="h-6 rounded-md border-amber-200 bg-white px-2 text-[11px] text-amber-700 shadow-none hover:bg-amber-50 focus-visible:ring-0"
              >
                Chọn thẻ
              </Button>
            ) : null}
          </div>

          {voucherUsageRows.length > 0 ? (
            <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] table-fixed text-sm">
              <colgroup>
                <col className="w-[44%]" />
                <col className="w-[28%]" />
                <col className="w-[12%]" />
                <col className="w-[16%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-left text-xs font-semibold text-slate-500">
                  <th className="px-2 py-1">Tên thẻ</th>
                  <th className="px-2 py-1">KTV</th>
                  <th className="px-2 py-1 text-center">Số buổi</th>
                  <th className="px-2 py-1 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {voucherUsageRows.map((row) => (
                  <tr
                    key={row.key}
                    className="border-b border-slate-100 align-top transition-colors hover:bg-white/80"
                  >
                    <td className="px-2 py-1">
                      <div className="min-w-0">
                        {onEditVoucherUsage && isEditable ? (
                          <button
                            type="button"
                            onClick={() =>
                              onEditVoucherUsage(
                                row.kind,
                                row.entryIndex,
                                row.kind === "times" ? row.usageIndex : undefined,
                              )
                            }
                            className="truncate text-left text-[13px] font-medium leading-5 text-gray-900 transition-colors hover:text-emerald-700"
                          >
                            {row.cardName}
                          </button>
                        ) : (
                          <div className="truncate text-[13px] font-medium leading-5 text-gray-900">
                            {row.cardName}
                          </div>
                        )}
                        {row.serviceName ? (
                          <div className="truncate text-[10.5px] leading-4 text-gray-500">
                            {row.serviceName}
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-2 py-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {row.technicianNames.length > 0 ? (
                          row.technicianNames.map((name, index) => (
                            <span
                              key={`${row.key}-tech-${index}`}
                              className="rounded-md border border-amber-100 bg-amber-50 px-1.5 py-0.5 text-amber-800"
                              title={name}
                            >
                              {name}
                            </span>
                          ))
                        ) : (
                          <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-slate-500">
                            Chưa chọn
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-1 text-center">
                      <input
                        type="number"
                        min={1}
                        value={row.quantity}
                        onChange={(event) =>
                          handleVoucherQuantityChange(row, event.target.value)
                        }
                        disabled={!isEditable}
                        className="h-6 w-11 rounded-md border border-gray-200 bg-white px-1 text-center text-[13px] shadow-none outline-none [appearance:textfield] focus:border-gray-300 disabled:cursor-not-allowed disabled:bg-gray-50"
                      />
                    </td>
                    <td className="px-2 py-1">
                      <div className="flex items-center justify-end gap-1.5">
                        {onEditVoucherUsage && isEditable ? (
                          <button
                            type="button"
                            onClick={() =>
                              onEditVoucherUsage(
                                row.kind,
                                row.entryIndex,
                                row.kind === "times" ? row.usageIndex : undefined,
                              )
                            }
                            className={inlineEditButtonClass}
                          >
                            <Pencil className="h-3 w-3" />
                            Sửa
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            removeVoucherUsageItem(
                              row.kind,
                              row.entryIndex,
                              row.usageIndex,
                            )
                          }
                          disabled={!isEditable}
                          className="shrink-0 rounded-md p-0.5 text-gray-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Xóa ${row.cardName}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          ) : (
            <div className="px-2 py-1 text-xs text-gray-400">
              Chưa có thẻ dịch vụ nào được sử dụng trong đơn hàng này.
            </div>
          )}
        </section>

      </div>

      <div className="shrink-0 border-t border-slate-200 bg-gradient-to-r from-slate-50 to-white px-3 py-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          Ghi chú đơn hàng
        </div>
        <Textarea
          value={state.order.note || ""}
          onChange={(event) => orderPatch({ note: event.target.value })}
          placeholder="Nhập ghi chú thao tác, dặn dò khách hoặc lưu ý nội bộ"
          disabled={!isEditable}
          className="mt-1 min-h-[48px] rounded-lg border-slate-200 bg-white px-2 py-1.5 text-sm shadow-none focus-visible:border-slate-300 focus-visible:ring-0"
        />
      </div>
    </div>
  );
}
