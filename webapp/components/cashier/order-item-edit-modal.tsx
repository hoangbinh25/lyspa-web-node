"use client";

import { useEffect, useMemo, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  EmployeeSelectDropdown,
  MultiEmployeeSelectDropdown,
} from "@/components/cashier/employee-select-dropdown";
import { OrderItemType } from "@/lib/types/enum";
import {
  CardType,
  getComboItemRefId,
  getServiceComboItems,
  type IServiceCombo,
} from "@/lib/types/voucher";
import { formatCurrencyVND } from "@/lib/utils/currency";
import type { OrderItem } from "@/contexts/reducer";
import { NumberInput } from "../ui/number-input";
import { useOrderForm } from "@/contexts/order-form-context";
import {
  useGetCustomerVoucherById,
  useGetVoucherById,
} from "@/queries/voucher";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export type OrderItemEditValues = {
  quantity: number;
  price?: number;
  discountAmount?: number;
  discountPercent?: number;
  serviceEmployeeIds?: number[];
  serviceEmployeeId?: number;
  serviceEmployeeNames?: string[];
  serviceEmployeeName?: string;
  consultantId?: number;
  consultantName?: string;
  salesId?: number;
  salesName?: string;
  referralId?: number;
  referralName?: string;
  comboUsageItems?: Array<{
    serviceId: number;
    name?: string;
    quantity: number;
    totalQuantity?: number;
    remainingQuantity?: number;
    serviceEmployeeId?: number;
    serviceEmployeeIds?: number[];
    serviceEmployeeName?: string;
    serviceEmployeeNames?: string[];
  }>;
};

type ComboUsageItemValue = NonNullable<OrderItemEditValues["comboUsageItems"]>[number];

const EMPTY_COMBO_SERVICES: IServiceCombo[] = [];
const EMPTY_COMBO_USAGE_ITEMS: ComboUsageItemValue[] = [];
const modalFieldHeightClass = "h-10";
const compactComboFieldHeightClass = "h-9";

type OrderItemEditModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: OrderItem | null;
  onSave: (values: OrderItemEditValues) => void;
  onRemove?: () => void;
  mode?: "edit" | "add";
};

export function OrderItemEditModal({
  open,
  onOpenChange,
  item,
  onSave,
  onRemove,
  mode = "edit",
}: OrderItemEditModalProps) {
  const { state } = useOrderForm();
  const isComboVoucherUsage =
    item?.type === OrderItemType.Voucher &&
    item?.price === 0 &&
    item?.voucherType === CardType.Combo;
  const comboUsageEntry = useMemo(() => {
    if (!isComboVoucherUsage || !item?.sourceVoucherId) return undefined;
    return state.voucher_infor.combo.find(
      (usage) => usage.customer_voucher_id === item.sourceVoucherId,
    );
  }, [isComboVoucherUsage, item?.sourceVoucherId, state.voucher_infor.combo]);
  const comboVoucherId = useMemo(() => {
    if (!isComboVoucherUsage) return undefined;
    return comboUsageEntry?.voucher_id ?? item?.voucherId;
  }, [comboUsageEntry?.voucher_id, isComboVoucherUsage, item?.voucherId]);
  const comboCustomerVoucherId = useMemo(() => {
    if (!isComboVoucherUsage) return undefined;
    return comboUsageEntry?.customer_voucher_id ?? item?.sourceVoucherId;
  }, [
    comboUsageEntry?.customer_voucher_id,
    isComboVoucherUsage,
    item?.sourceVoucherId,
  ]);
  const { data: comboCustomerVoucherDetail } = useGetCustomerVoucherById(
    Number(comboCustomerVoucherId ?? 0),
    {
      enabled: Number.isFinite(comboCustomerVoucherId),
    }
  );
  const { data: comboVoucherDetail } = useGetVoucherById(
    Number(comboVoucherId ?? 0),
    {
      enabled: Number.isFinite(comboVoucherId),
    }
  );
  const comboDetailServices = useMemo(() => {
    const services = getServiceComboItems(
      comboCustomerVoucherDetail?.combo_items,
      comboCustomerVoucherDetail?.services,
      comboVoucherDetail?.combo_items,
      comboVoucherDetail?.services,
    );
    return services.length ? services : EMPTY_COMBO_SERVICES;
  }, [
    comboCustomerVoucherDetail?.combo_items,
    comboCustomerVoucherDetail?.services,
    comboVoucherDetail?.combo_items,
    comboVoucherDetail?.services,
  ]);
  const comboServiceNameMap = useMemo(() => {
    const services = comboDetailServices;
    return new Map(
      services.map((svc) => [getComboItemRefId(svc), svc.service_name]),
    );
  }, [comboDetailServices]);
  const comboUsageItems = useMemo<ComboUsageItemValue[]>(() => {
    if (!isComboVoucherUsage) return EMPTY_COMBO_USAGE_ITEMS;

    const usageMap = new Map(
      (comboUsageEntry?.usage_items || [])
        .filter((usage) => Number.isFinite(usage.service_id))
        .map((usage) => [usage.service_id as number, usage]),
    );
    const detailServices = comboDetailServices;

    if (detailServices.length > 0) {
      return detailServices.map((service) => {
        const usage = usageMap.get(getComboItemRefId(service));
        return {
          serviceId: getComboItemRefId(service),
          name:
            service.service_name ||
            comboServiceNameMap.get(getComboItemRefId(service)),
          quantity: usage?.qty ?? 0,
          totalQuantity: service.initial_quantity ?? service.quantity ?? 0,
          remainingQuantity:
            service.remaining_quantity ??
            service.quantity ??
            service.initial_quantity ??
            0,
          serviceEmployeeId: usage?.service_employee_id,
          serviceEmployeeIds:
            usage?.service_employee_ids?.length
              ? usage.service_employee_ids
              : typeof usage?.service_employee_id === "number"
                ? [usage.service_employee_id]
                : [],
          serviceEmployeeName: usage?.service_employee_name,
          serviceEmployeeNames:
            usage?.service_employee_names?.length
              ? usage.service_employee_names
              : usage?.service_employee_name
                ? [usage.service_employee_name]
                : [],
        };
      });
    }

    return Array.from(usageMap.entries()).map(([serviceId, usage]) => ({
      serviceId,
      name: usage.service_name || comboServiceNameMap.get(serviceId),
      quantity: usage.qty,
      totalQuantity: undefined,
      remainingQuantity: undefined,
      serviceEmployeeId: usage.service_employee_id,
      serviceEmployeeIds:
        usage.service_employee_ids?.length
          ? usage.service_employee_ids
          : typeof usage.service_employee_id === "number"
            ? [usage.service_employee_id]
            : [],
      serviceEmployeeName: usage.service_employee_name,
      serviceEmployeeNames:
        usage.service_employee_names?.length
          ? usage.service_employee_names
          : usage.service_employee_name
            ? [usage.service_employee_name]
            : [],
    }));
  }, [
    comboDetailServices,
    comboServiceNameMap,
    comboUsageEntry?.usage_items,
    isComboVoucherUsage,
  ]);
  const formValues = useMemo<OrderItemEditValues>(
    () => ({
      quantity: item?.quantity ?? 1,
      price: item?.price ?? 0,
      discountAmount: item?.discountAmount ?? undefined,
      discountPercent: item?.discountPercent ?? undefined,
      serviceEmployeeIds: item?.serviceEmployeeIds ?? [],
      serviceEmployeeId: item?.serviceEmployeeId ?? undefined,
      serviceEmployeeNames: item?.serviceEmployeeNames ?? [],
      serviceEmployeeName: item?.serviceEmployeeName ?? undefined,
      consultantId: item?.consultantId ?? undefined,
      consultantName: item?.consultantName ?? undefined,
      salesId: item?.salesId ?? undefined,
      salesName: item?.salesName ?? undefined,
      referralId: item?.referralId ?? undefined,
      referralName: item?.referralName ?? undefined,
      comboUsageItems,
    }),
    [comboUsageItems, item],
  );
  const form = useForm<OrderItemEditValues>({
    defaultValues: formValues,
  });
  const lastResetSignatureRef = useRef<string>("");

  useEffect(() => {
    if (open) return;
    lastResetSignatureRef.current = "";
  }, [open]);

  useEffect(() => {
    if (!open || !item) return;
    const resetSignature = JSON.stringify({
      itemId: item.id,
      orderDetailId: item.orderDetailId,
      sourceVoucherId: item.sourceVoucherId,
      values: formValues,
    });
    if (lastResetSignatureRef.current === resetSignature) return;
    lastResetSignatureRef.current = resetSignature;
    form.reset(formValues);
  }, [form, formValues, item, open]);

  const quantity = form.watch("quantity") ?? 0;
  const canEditUnitPrice =
    item?.type === OrderItemType.Product ||
    item?.type === OrderItemType.ServiceSession ||
    (item?.type === OrderItemType.Voucher && item.price > 0);
  const watchedPrice = form.watch("price");
  const effectiveUnitPrice = useMemo(() => {
    const fallbackPrice =
      Number.isFinite(item?.price) && (item?.price as number) >= 0
        ? Number(item?.price)
        : 0;

    if (!canEditUnitPrice) return fallbackPrice;

    return Number.isFinite(watchedPrice) && (watchedPrice as number) >= 0
      ? Number(watchedPrice)
      : fallbackPrice;
  }, [canEditUnitPrice, item?.price, watchedPrice]);
  const totalAmount = useMemo(() => {
    const value = Number.isFinite(quantity) ? quantity : 0;
    return effectiveUnitPrice * value;
  }, [effectiveUnitPrice, quantity]);
  const isVoucherUsage = item?.type === OrderItemType.Voucher && item.price === 0;
  const isCompactVoucherUsage = isVoucherUsage && !isComboVoucherUsage;

  const discountAmount = form.watch("discountAmount");
  const discountPercent = form.watch("discountPercent");
  const comboUsageFormItems = form.watch("comboUsageItems") ?? EMPTY_COMBO_USAGE_ITEMS;
  const hasSelectedComboUsage = useMemo(
    () =>
      comboUsageFormItems.some(
        (entry) => Number.isFinite(entry.quantity) && (entry.quantity ?? 0) > 0,
      ),
    [comboUsageFormItems],
  );
  const discountSourceRef = useRef<"amount" | "percent" | null>(null);

  useEffect(() => {
    if (!item) {
      discountSourceRef.current = null;
      return;
    }
    if (Number.isFinite(item.discountAmount)) {
      discountSourceRef.current = "amount";
      return;
    }
    if (Number.isFinite(item.discountPercent)) {
      discountSourceRef.current = "percent";
      return;
    }
    discountSourceRef.current = null;
  }, [item]);

  const clampAmount = (val: number | undefined) => {
    if (!Number.isFinite(val)) return undefined;
    return Math.max(0, Math.min(val as number, totalAmount));
  };

  const clampPercent = (val: number | undefined) => {
    if (!Number.isFinite(val)) return undefined;
    return Math.max(0, Math.min(val as number, 100));
  };

  const clampPrice = (val: number | undefined) => {
    if (!Number.isFinite(val)) return undefined;
    return Math.max(0, Math.round(val as number));
  };

  const handleSubmit = form.handleSubmit((values) => {
    if (isComboVoucherUsage) {
      const hasPositiveUsage = (values.comboUsageItems ?? []).some(
        (entry) => Number.isFinite(entry.quantity) && (entry.quantity ?? 0) > 0,
      );
      if (!hasPositiveUsage) {
        toast.error("Vui lòng nhập số buổi sử dụng lớn hơn 0 cho ít nhất một dịch vụ trong combo.");
        return;
      }
    }

    const normalizedPrice = canEditUnitPrice
      ? clampPrice(values.price) ?? effectiveUnitPrice
      : effectiveUnitPrice;
    const normalizedAmount = clampAmount(values.discountAmount);
    const normalizedPercent = clampPercent(values.discountPercent);
    const hasAmount =
      Number.isFinite(normalizedAmount) && (normalizedAmount as number) > 0;
    const hasPercent =
      Number.isFinite(normalizedPercent) && (normalizedPercent as number) > 0;
    const discountSource =
      discountSourceRef.current ??
      (hasAmount ? "amount" : hasPercent ? "percent" : null);

    if (discountSource === "amount" && hasAmount) {
      onSave({
        ...values,
        price: normalizedPrice,
        discountAmount: normalizedAmount,
        discountPercent: undefined,
      });
      return;
    }

    if (discountSource === "percent" && hasPercent) {
      onSave({
        ...values,
        price: normalizedPrice,
        discountAmount: undefined,
        discountPercent: normalizedPercent,
      });
      return;
    }

    if (hasAmount) {
      onSave({
        ...values,
        price: normalizedPrice,
        discountAmount: normalizedAmount,
        discountPercent: undefined,
      });
      return;
    }

    if (hasPercent) {
      onSave({
        ...values,
        price: normalizedPrice,
        discountAmount: undefined,
        discountPercent: normalizedPercent,
      });
      return;
    }

    onSave({
      ...values,
      price: normalizedPrice,
      discountAmount: undefined,
      discountPercent: undefined,
    });
  });

  const appliedDiscount = useMemo(() => {
    if (Number.isFinite(discountAmount)) {
      return Math.min(discountAmount as number, totalAmount);
    }
    if (Number.isFinite(discountPercent)) {
      return Math.min(
        ((discountPercent as number) / 100) * totalAmount,
        totalAmount,
      );
    }
    return 0;
  }, [discountAmount, discountPercent, totalAmount]);
  const totalAfterDiscount = Math.max(0, totalAmount - appliedDiscount);

  const upsertComboUsageItem = (
    serviceId: number,
    patch: Partial<ComboUsageItemValue>,
  ) => {
    const current = form.getValues("comboUsageItems") || [];
    const existing =
      current.find((entry) => entry.serviceId === serviceId) ||
      comboUsageItems.find((entry) => entry.serviceId === serviceId);
    const hasServiceEmployeeIdPatch = Object.prototype.hasOwnProperty.call(
      patch,
      "serviceEmployeeId",
    );
    const hasServiceEmployeeIdsPatch = Object.prototype.hasOwnProperty.call(
      patch,
      "serviceEmployeeIds",
    );
    const hasServiceEmployeeNamePatch = Object.prototype.hasOwnProperty.call(
      patch,
      "serviceEmployeeName",
    );
    const hasServiceEmployeeNamesPatch = Object.prototype.hasOwnProperty.call(
      patch,
      "serviceEmployeeNames",
    );
    const nextEntry: ComboUsageItemValue = {
      serviceId,
      name: patch.name ?? existing?.name,
      quantity:
        typeof patch.quantity === "number"
          ? patch.quantity
          : existing?.quantity ?? 0,
      totalQuantity: patch.totalQuantity ?? existing?.totalQuantity,
      remainingQuantity: patch.remainingQuantity ?? existing?.remainingQuantity,
      serviceEmployeeId:
        hasServiceEmployeeIdPatch
          ? patch.serviceEmployeeId
          : existing?.serviceEmployeeId,
      serviceEmployeeIds:
        hasServiceEmployeeIdsPatch
          ? patch.serviceEmployeeIds
          : existing?.serviceEmployeeIds,
      serviceEmployeeName:
        hasServiceEmployeeNamePatch
          ? patch.serviceEmployeeName
          : existing?.serviceEmployeeName,
      serviceEmployeeNames:
        hasServiceEmployeeNamesPatch
          ? patch.serviceEmployeeNames
          : existing?.serviceEmployeeNames,
    };
    const hasEntry = current.some((entry) => entry.serviceId === serviceId);
    const next = hasEntry
      ? current.map((entry) =>
        entry.serviceId === serviceId ? nextEntry : entry,
      )
      : [...current, nextEntry];
    form.setValue("comboUsageItems", next, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  useEffect(() => {
    const lineTotal = totalAmount;
    if (lineTotal <= 0) return;

    const hasAmount = Number.isFinite(discountAmount);
    const hasPercent = Number.isFinite(discountPercent);

    // Giữ giá trị dẫn xuất dựa trên nguồn nhập cuối cùng (amount hoặc percent)
    if (discountSourceRef.current === "amount" && hasAmount) {
      const nextPercent = clampPercent(((discountAmount as number) / lineTotal) * 100);
      const rounded = Number((nextPercent ?? 0).toFixed(2));
      const current = form.getValues("discountPercent");
      if (!Number.isFinite(current) || Math.abs((current as number) - rounded) > 0.01) {
        form.setValue("discountPercent", rounded, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      return;
    }

    if (discountSourceRef.current === "percent" && hasPercent) {
      const nextAmount =
        clampAmount(((discountPercent as number) / 100) * lineTotal) ?? 0;
      const rounded = Math.round(nextAmount);
      const current = form.getValues("discountAmount");
      if (!Number.isFinite(current) || Math.abs((current as number) - rounded) > 0.5) {
        form.setValue("discountAmount", rounded, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      return;
    }

    // Nếu chưa xác định nguồn, giữ đồng bộ cơ bản
    if (hasPercent && !hasAmount) {
      const nextAmount =
        clampAmount(((discountPercent as number) / 100) * lineTotal) ?? 0;
      form.setValue("discountAmount", Math.round(nextAmount), {
        shouldDirty: false,
        shouldValidate: true,
      });
    } else if (hasAmount && !hasPercent) {
      const nextPercent =
        clampPercent(((discountAmount as number) / lineTotal) * 100) ?? 0;
      form.setValue("discountPercent", Number(nextPercent.toFixed(2)), {
        shouldDirty: false,
        shouldValidate: true,
      });
    }
  }, [discountAmount, discountPercent, form, totalAmount]);

  const maxQuantity = item?.isAssignedVoucher ? item.quantity : undefined;
  const showServiceEmployee =
    item?.type === OrderItemType.ServiceSession ||
    (item?.type === OrderItemType.Voucher &&
      item.price === 0 &&
      !isComboVoucherUsage);
  const showSalesAssignments =
    item?.type === OrderItemType.Product ||
    item?.type === OrderItemType.ServiceSession ||
    (item?.type === OrderItemType.Voucher && item.price > 0);
  const serviceEmployeeLabel =
    item?.type === OrderItemType.ServiceSession
      ? "Nhân viên phục vụ"
      : "Nhân viên thực hiện";
  const title = useMemo(() => {
    if (isComboVoucherUsage) return "Sử dụng thẻ combo";
    if (isVoucherUsage) {
      return item?.voucherType === CardType.ByAmount
        ? "Sử dụng thẻ tiền"
        : "Sử dụng thẻ dịch vụ";
    }

    const action = mode === "add" ? "Thêm" : "Chỉnh sửa";
    switch (item?.type) {
      case OrderItemType.ServiceSession:
        return `${action} dịch vụ`;
      case OrderItemType.Voucher:
        return `${action} thẻ dịch vụ`;
      case OrderItemType.Product:
      default:
        return `${action} sản phẩm`;
    }
  }, [isComboVoucherUsage, isVoucherUsage, item?.type, item?.voucherType, mode]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          isComboVoucherUsage
            ? "sm:max-w-[820px] max-h-[88vh] overflow-y-auto"
            : isCompactVoucherUsage
              ? "sm:max-w-xl max-h-[88vh] overflow-y-auto"
              : "sm:max-w-2xl max-h-[92vh] overflow-y-auto",
        )}
      >
        <DialogHeader
          className={cn(
            "border-b",
            isComboVoucherUsage ? "pb-2" : "pb-2.5",
          )}
        >
          <DialogTitle className="text-base font-bold text-gray-900">
            {title}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className={cn(
            "py-3",
            isComboVoucherUsage
              ? "space-y-2"
              : isCompactVoucherUsage
                ? "space-y-2.5"
                : "space-y-3.5",
          )}
        >
          <div
            className={cn(
              "bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg border border-gray-300",
              isComboVoucherUsage ? "p-2" : isCompactVoucherUsage ? "p-2.5" : "p-3",
            )}
          >
            <div
              className={cn(
                "flex items-start justify-between gap-2",
                isComboVoucherUsage ? "mb-1.5" : "mb-2.5",
              )}
            >
              <div className="flex-1 min-w-0">
                <div
                  className={cn(
                    "font-bold text-gray-900",
                    isComboVoucherUsage ? "mb-1 text-[15px]" : "mb-1.5 text-sm",
                  )}
                >
                  {item?.name}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 bg-white border border-gray-200 rounded font-medium text-gray-600">
                    {item?.code || "SP001"}
                  </span>
                  {!isVoucherUsage && (
                    <span className="font-semibold text-gray-800">
                      {formatCurrencyVND(effectiveUnitPrice)}
                    </span>
                  )}
                  {item?.type === OrderItemType.Voucher && item.price === 0 && (
                    <span className="px-2 py-0.5 bg-blue-50 border border-blue-200 rounded text-blue-700 font-medium text-[10px]">
                      Sử dụng thẻ
                    </span>
                  )}
                  {item?.type === OrderItemType.Voucher && item.price > 0 && (
                    <span className="px-2 py-0.5 bg-green-50 border border-green-200 rounded text-green-700 font-medium text-[10px]">
                      Gán thẻ mới
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div
              className={cn(
                "rounded-md border border-gray-200 bg-white",
                isComboVoucherUsage || isCompactVoucherUsage
                  ? "p-2.5"
                  : "flex items-center justify-between gap-3 p-2",
              )}
            >
              {isComboVoucherUsage ? (
                <div className="w-full space-y-1.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <div className="min-w-0">
                      <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-700">
                        Dịch vụ trong combo
                      </label>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Chọn nhân viên và nhập số buổi sử dụng.
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 shadow-sm">
                      {comboUsageItems.length} dịch vụ
                    </span>
                  </div>
                  <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
                    {comboUsageItems.length === 0 && (
                      <div className="px-3 py-2 text-xs text-gray-500">
                        Chưa có dịch vụ nào trong combo này.
                      </div>
                    )}
                    {comboUsageItems.length > 0 && (
                      <div className="hidden border-b border-slate-200 bg-slate-50 px-3 py-1.5 md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_88px] md:gap-2">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Dịch vụ
                        </div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Nhân viên
                        </div>
                        <div className="text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Số buổi
                        </div>
                      </div>
                    )}
                    {comboUsageItems.map((usage) => {
                      const currentUsage =
                        comboUsageFormItems.find(
                          (entry) => entry.serviceId === usage.serviceId,
                        ) ?? usage;
                      const quantity = currentUsage?.quantity ?? 0;
                      const employeeValues = currentUsage?.serviceEmployeeIds ?? [];
                      const remainingLabel =
                        typeof usage.remainingQuantity === "number" &&
                        typeof usage.totalQuantity === "number"
                          ? `${usage.remainingQuantity}/${usage.totalQuantity} buổi còn lại`
                          : `ID: ${usage.serviceId}`;

                      return (
                        <div
                          key={usage.serviceId}
                          className="grid gap-2 border-t border-slate-100 px-3 py-2 first:border-t-0 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_88px] md:items-center"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="truncate text-[13px] font-semibold leading-5 text-slate-900">
                                {usage.name || `Dịch vụ #${usage.serviceId}`}
                              </div>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                {remainingLabel}
                              </span>
                            </div>
                          </div>
                          <div className="min-w-0">
                            <div className="mb-1 text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500 md:hidden">
                              Nhân viên
                            </div>
                            <MultiEmployeeSelectDropdown
                              values={employeeValues}
                              onChange={(ids) => {
                                upsertComboUsageItem(usage.serviceId, {
                                  name: usage.name,
                                  serviceEmployeeIds: ids,
                                  serviceEmployeeId:
                                    ids.length > 0 ? ids[0] : undefined,
                                });
                              }}
                              onChangeDetailed={(ids, employees) => {
                                const names = employees.map((emp) => emp.full_name);
                                upsertComboUsageItem(usage.serviceId, {
                                  name: usage.name,
                                  serviceEmployeeIds: ids,
                                  serviceEmployeeId:
                                    ids.length > 0 ? ids[0] : undefined,
                                  serviceEmployeeNames: names,
                                  serviceEmployeeName:
                                    names.length > 0 ? names[0] : undefined,
                                });
                              }}
                              placeholder="Chọn nhân viên"
                              className={cn(
                                compactComboFieldHeightClass,
                                "w-full justify-between border border-slate-200 bg-slate-50 text-xs text-slate-700 hover:bg-slate-100",
                              )}
                              showFullName
                            />
                          </div>
                          <div className="w-[88px] shrink-0">
                            <div className="mb-1 text-right text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500 md:hidden">
                              Số buổi
                            </div>
                            <NumberInput
                              min={0}
                              step={1}
                              value={quantity}
                              onChange={(val) => {
                                const safeVal = Number.isFinite(val)
                                  ? Math.max(0, val)
                                  : 0;
                                upsertComboUsageItem(usage.serviceId, {
                                  name: usage.name,
                                  quantity: safeVal,
                                  totalQuantity: usage.totalQuantity,
                                  remainingQuantity: usage.remainingQuantity,
                                });
                              }}
                              className={cn(
                                compactComboFieldHeightClass,
                                "w-[88px] border-slate-300 text-sm font-bold",
                              )}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : isCompactVoucherUsage ? (
                <div className="grid w-full gap-2.5 rounded-md border border-gray-100 bg-slate-50/60 p-3 sm:grid-cols-[108px_minmax(0,1fr)] sm:items-end">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-gray-700">
                      Số lượng
                    </label>
                    <Controller
                      control={form.control}
                      name="quantity"
                      rules={{
                        min: 1,
                        validate: (value) => {
                          if (!Number.isFinite(value)) return false;
                          if (typeof maxQuantity === "number") {
                            return value <= maxQuantity;
                          }
                          return true;
                        },
                      }}
                      render={({ field }) => (
                        <NumberInput
                          min={1}
                          step={1}
                          max={maxQuantity}
                          value={
                            Number.isFinite(field.value as number) &&
                              (field.value as number) > 0
                              ? (field.value as number)
                              : 1
                          }
                          onChange={(val) => {
                            const next = Number.isFinite(val)
                              ? Math.max(1, val)
                              : 1;
                            field.onChange(next);
                          }}
                          className={cn(
                            modalFieldHeightClass,
                            "w-full border-gray-300 bg-white text-sm font-bold",
                          )}
                        />
                      )}
                    />
                  </div>

                  {showServiceEmployee ? (
                    <div className="min-w-0 space-y-1">
                      <label className="block text-[11px] font-semibold text-gray-700">
                        {serviceEmployeeLabel}
                      </label>
                      <MultiEmployeeSelectDropdown
                        values={
                          form.watch("serviceEmployeeIds")?.length
                            ? form.watch("serviceEmployeeIds")
                            : form.watch("serviceEmployeeId")
                              ? [form.watch("serviceEmployeeId") as number]
                              : []
                        }
                        onChange={(ids) => {
                          form.setValue("serviceEmployeeIds", ids, {
                            shouldDirty: true,
                          });
                          form.setValue("serviceEmployeeId", undefined, {
                            shouldDirty: true,
                          });
                        }}
                        onChangeDetailed={(ids, employees) => {
                          const names = employees.map((emp) => emp.full_name);
                          form.setValue("serviceEmployeeNames", names, {
                            shouldDirty: true,
                          });
                          form.setValue(
                            "serviceEmployeeName",
                            names.length ? names[0] : undefined,
                            { shouldDirty: true },
                          );
                        }}
                        placeholder="Chọn nhân viên"
                        className={cn(
                          modalFieldHeightClass,
                          "w-full justify-between border border-red-200 bg-white text-xs text-gray-700 hover:bg-red-50",
                        )}
                        showFullName
                      />
                    </div>
                  ) : null}
                </div>
              ) : (
                <div
                  className={cn(
                    "w-full rounded-md border border-gray-200 bg-white p-4",
                    !isVoucherUsage &&
                    (canEditUnitPrice
                      ? "grid gap-4 md:grid-cols-[120px_minmax(0,1fr)_220px] md:items-end"
                      : "grid gap-4 md:grid-cols-[minmax(0,1fr)_220px] md:items-end"),
                  )}
                >
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 block">
                      Số lượng
                    </label>
                    <Controller
                      control={form.control}
                      name="quantity"
                      rules={{
                        min: 1,
                        validate: (value) => {
                          if (!Number.isFinite(value)) return false;
                          if (typeof maxQuantity === "number") {
                            return value <= maxQuantity;
                          }
                          return true;
                        },
                      }}
                      render={({ field }) => (
                        <NumberInput
                          min={1}
                          step={1}
                          max={maxQuantity}
                          value={
                            Number.isFinite(field.value as number) &&
                              (field.value as number) > 0
                              ? (field.value as number)
                              : 1
                          }
                          onChange={(val) => {
                            const next = Number.isFinite(val)
                              ? Math.max(1, val)
                              : 1;
                            field.onChange(next);
                          }}
                          className={cn(
                            modalFieldHeightClass,
                            "w-full max-w-[120px] border-gray-300 text-sm font-bold",
                          )}
                        />
                      )}
                    />
                  </div>

                  {canEditUnitPrice && (
                    <div className="max-w-none space-y-1">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Đơn giá
                      </label>
                      <Controller
                        control={form.control}
                        name="price"
                        rules={{ min: 0 }}
                        render={({ field }) => (
                          <NumberInput
                            isMoney
                            min={0}
                            step={1000}
                            placeholder="0"
                            value={
                              Number.isFinite(field.value as number)
                                ? (field.value as number)
                                : ""
                            }
                            onChange={(val) => {
                              field.onChange(
                                Number.isFinite(val) ? Math.max(0, val) : 0,
                              );
                            }}
                            className={cn(
                              modalFieldHeightClass,
                              "border-emerald-200 bg-emerald-50/50 text-sm font-semibold",
                            )}
                          />
                        )}
                      />
                    </div>
                  )}
                  {!isVoucherUsage && (
                    <div className="flex items-end md:justify-end">
                      <div className="flex w-full items-center justify-between gap-3 rounded border border-green-300 bg-green-50 px-4 py-3 md:max-w-[220px]">
                        <span className="text-xs font-medium leading-5 text-gray-600">
                          Thành tiền:
                        </span>
                        <div className="text-right">
                          <div className="text-base font-bold text-green-700">
                            {formatCurrencyVND(totalAfterDiscount)}
                          </div>
                          {appliedDiscount > 0 && (
                            <div className="text-[10px] text-gray-500 line-through">
                              {formatCurrencyVND(totalAmount)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {item?.isAssignedVoucher && (
              <div className="mt-2 text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 flex items-center gap-1">
                <span>⚠️</span>
                <span>Thẻ đang gán không thể tăng số lượng</span>
              </div>
            )}
          </div>

          {!isVoucherUsage && (
            <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <label className="text-xs font-semibold text-gray-800">
                  Giảm giá dòng hàng
                </label>
                <span className="pt-0.5 text-[10px] text-gray-500 md:text-right">
                  Nhập số tiền hoặc % (ưu tiên số tiền)
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-blue-700 block">
                    Số tiền (VND)
                  </label>
                  <Controller
                    control={form.control}
                    name="discountAmount"
                    rules={{ min: 0 }}
                    render={({ field }) => (
                      <NumberInput
                        isMoney
                        min={0}
                        step={1000}
                        placeholder="0"
                        value={Number.isFinite(field.value as number) ? (field.value as number) : ""}
                        onChange={(val) => {
                          discountSourceRef.current = Number.isFinite(val) ? "amount" : null;
                          const capped = clampAmount(val);
                          if (Number.isFinite(capped)) {
                            field.onChange(capped);
                          } else {
                            field.onChange(undefined);
                          }
                        }}
                        className={cn(
                          modalFieldHeightClass,
                          "border-blue-200 text-sm font-semibold",
                        )}
                      />
                    )}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-medium text-amber-700 block">
                    Phần trăm (%)
                  </label>
                  <Controller
                    control={form.control}
                    name="discountPercent"
                    rules={{ min: 0, max: 100 }}
                    render={({ field }) => (
                      <NumberInput
                        min={0}
                        max={100}
                        step={0.1}
                        maxDecimal={2}
                        placeholder="0"
                        value={Number.isFinite(field.value as number) ? (field.value as number) : ""}
                        onChange={(val) => {
                          discountSourceRef.current = Number.isFinite(val) ? "percent" : null;
                          const capped = clampPercent(val);
                          if (Number.isFinite(capped)) {
                            field.onChange(capped);
                          } else {
                            field.onChange(undefined);
                          }
                        }}
                        className={cn(
                          modalFieldHeightClass,
                          "border-amber-200 text-sm font-semibold",
                        )}
                      />
                    )}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-gray-100 pt-2 text-xs">
                <span className="text-gray-600">Giảm giá áp dụng:</span>
                <div className="flex items-center gap-1 font-bold text-green-700">
                  <span
                    className={
                      appliedDiscount > 0 ? "text-rose-600" : "text-gray-500"
                    }
                  >
                    {appliedDiscount > 0
                      ? `-${formatCurrencyVND(appliedDiscount)}`
                      : formatCurrencyVND(0)}
                  </span>
                  {appliedDiscount > 0 &&
                    typeof discountPercent === "number" &&
                    discountPercent > 0 &&
                    typeof discountAmount !== "number" && (
                      <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 border border-gray-200 rounded px-1 py-0.5">
                        ({discountPercent}%)
                      </span>
                    )}
                </div>
              </div>
            </div>
          )}

          {!isComboVoucherUsage && !isCompactVoucherUsage && !showServiceEmployee && !showSalesAssignments ? (
            <div className="bg-gray-50 rounded-lg border border-gray-200 p-2.5 text-xs text-gray-500 text-center">
              Không cần phân công nhân sự
            </div>
          ) : !isComboVoucherUsage && !isCompactVoucherUsage ? (
            <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
              <label className="text-xs font-semibold text-gray-800 block">
                Nhân sự phụ trách
              </label>

              {showServiceEmployee && (
                <div className="rounded-md border border-red-100 bg-red-50/50 p-3 space-y-1.5">
                  <label className="text-[10px] font-medium text-red-800 block">
                    {serviceEmployeeLabel}
                  </label>
                  <MultiEmployeeSelectDropdown
                    values={
                      form.watch("serviceEmployeeIds")?.length
                        ? form.watch("serviceEmployeeIds")
                        : form.watch("serviceEmployeeId")
                          ? [form.watch("serviceEmployeeId") as number]
                          : []
                    }
                    onChange={(ids) => {
                      form.setValue("serviceEmployeeIds", ids, {
                        shouldDirty: true,
                      });
                      form.setValue("serviceEmployeeId", undefined, {
                        shouldDirty: true,
                      });
                    }}
                    onChangeDetailed={(ids, employees) => {
                      const names = employees.map((emp) => emp.full_name);
                      form.setValue("serviceEmployeeNames", names, {
                        shouldDirty: true,
                      });
                      form.setValue(
                        "serviceEmployeeName",
                        names.length ? names[0] : undefined,
                        { shouldDirty: true },
                      );
                    }}
                    placeholder="Chọn nhân viên"
                    className={cn(
                      modalFieldHeightClass,
                      "w-full justify-between border border-red-200 bg-white text-xs text-gray-700 hover:bg-red-50",
                    )}
                    showFullName
                  />
                </div>
              )}

              {showSalesAssignments && (
                <div
                  className={cn(
                    "space-y-2",
                    showServiceEmployee && "border-t border-gray-100 pt-3",
                  )}
                >
                  <label className="text-[10px] font-medium text-gray-700 block">
                    Phân bổ nhân sự
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-blue-700 block">
                        Tư vấn
                      </label>
                      <EmployeeSelectDropdown
                        value={form.watch("consultantId")}
                        onSelect={(id, name) => {
                          form.setValue("consultantId", id || undefined, {
                            shouldDirty: true,
                          });
                          form.setValue("consultantName", name || undefined, {
                            shouldDirty: true,
                          });
                        }}
                        placeholder="Chọn"
                        className={cn(
                          modalFieldHeightClass,
                          "w-full justify-between border border-blue-200 bg-white text-xs text-gray-700 hover:bg-blue-50",
                        )}
                        showFullName
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-purple-700 block">
                        Bán hàng
                      </label>
                      <EmployeeSelectDropdown
                        value={form.watch("salesId")}
                        onSelect={(id, name) => {
                          form.setValue("salesId", id || undefined, {
                            shouldDirty: true,
                          });
                          form.setValue("salesName", name || undefined, {
                            shouldDirty: true,
                          });
                        }}
                        placeholder="Chọn"
                        className={cn(
                          modalFieldHeightClass,
                          "w-full justify-between border border-purple-200 bg-white text-xs text-gray-700 hover:bg-purple-50",
                        )}
                        showFullName
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-amber-700 block">
                        Giới thiệu
                      </label>
                      <EmployeeSelectDropdown
                        value={form.watch("referralId")}
                        onSelect={(id, name) => {
                          form.setValue("referralId", id || undefined, {
                            shouldDirty: true,
                          });
                          form.setValue("referralName", name || undefined, {
                            shouldDirty: true,
                          });
                        }}
                        placeholder="Chọn"
                        className={cn(
                          modalFieldHeightClass,
                          "w-full justify-between border border-amber-200 bg-white text-xs text-gray-700 hover:bg-amber-50",
                        )}
                        showFullName
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : null}
          <DialogFooter
            className={cn(
              "border-t gap-2 sm:justify-end",
              isComboVoucherUsage ? "pt-2" : "pt-2.5",
            )}
          >
            <Button
              variant="outline"
              type="button"
              onClick={() => onOpenChange(false)}
              className={cn(
                "px-3 text-xs bg-transparent",
                isComboVoucherUsage ? "h-8" : "h-9",
              )}
            >
              Hủy
            </Button>
            {mode === "edit" && onRemove && (
              <Button
                type="button"
                variant="destructive"
                onClick={onRemove}
                className={cn(
                  "px-3 text-xs",
                  isComboVoucherUsage ? "h-8" : "h-9",
                )}
              >
                Xóa sản phẩm
              </Button>
            )}
            <Button
              type="submit"
              disabled={isComboVoucherUsage && !hasSelectedComboUsage}
              className={cn(
                "bg-blue-600 hover:bg-blue-700 px-4 text-xs font-semibold disabled:opacity-50 disabled:pointer-events-none",
                isComboVoucherUsage ? "h-8" : "h-9",
              )}
            >
              {mode === "add" ? "Thêm" : "Cập nhật"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
