"use client";

import { useOrderForm } from "@/contexts/order-form-context";
import type { OrderItem } from "@/contexts/reducer";
import { OrderItemType, OwnershipStatus } from "@/lib/types/enum";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { useAddOrderVouchers, useGetOrderDetail } from "@/queries/order";
import { useGetCustomerVouchers } from "@/queries/voucher";
import { useAuth } from "@/contexts/auth-context";
import { CreditCard, Edit2, RotateCcw, UserCircle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "../ui/button";
import { ServiceCardsModal } from "./service-cards-modal";
import { toast } from "sonner";
import type { IUsedVoucher } from "@/lib/api/voucher";
import {
  buildPayloadComponents,
  buildUsageOrderItems,
  mergeUsageEntriesWithLocalMetadata,
  normalizeUsageEntries,
  processSelectedCards,
  pruneUntouchedEntries,
  validateMissingEmployees,
  type ServiceCardSelection,
} from "./service-card-utils";

interface ServiceCardModalPreset {
  customerVoucherId?: number | null;
  step?: "select" | "assign";
}

const buildItemSyncSignature = (items: OrderItem[]) =>
  JSON.stringify(
    items.map((item) => ({
      id: item.id,
      orderDetailId: item.orderDetailId ?? null,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      type: item.type,
      code: item.code ?? "",
      discountAmount: item.discountAmount ?? null,
      discountPercent: item.discountPercent ?? null,
      serviceEmployeeId: item.serviceEmployeeId ?? null,
      serviceEmployeeIds: item.serviceEmployeeIds ?? [],
      serviceEmployeeName: item.serviceEmployeeName ?? "",
      serviceEmployeeNames: item.serviceEmployeeNames ?? [],
      consultantId: item.consultantId ?? null,
      consultantName: item.consultantName ?? "",
      salesId: item.salesId ?? null,
      salesName: item.salesName ?? "",
      referralId: item.referralId ?? null,
      referralName: item.referralName ?? "",
    })),
  );

const buildVoucherInforSignature = (voucherInfor: {
  money?: any[];
  times?: any[];
  combo?: any[];
}) =>
  JSON.stringify({
    money: voucherInfor.money ?? [],
    times: voucherInfor.times ?? [],
    combo: voucherInfor.combo ?? [],
  });

const formatDiscountPercent = (percent: number) => {
  const rounded = Math.round(percent * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
};

export const OrderListing = ({
  onEditCustomer,
  onResetOrder,
  onEditItem,
  activeOrderId = 0,
  serviceCardModalSignal = 0,
  serviceCardModalPreset = null,
  onResetServiceCardPreset,
}: {
  onEditCustomer: () => void;
  onResetOrder: () => void;
  onEditItem: (item: OrderItem) => void;
  activeOrderId?: number;
  serviceCardModalSignal?: number;
  serviceCardModalPreset?: ServiceCardModalPreset | null;
  onResetServiceCardPreset?: () => void;
}) => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const { user } = useAuth();
  const { state, itemsSet, addVoucher, voucherInforPatch } = useOrderForm();
  const contentShellClass = "w-full";
  const [showServiceCardsModal, setShowServiceCardsModal] = useState(false);
  const prevOrderIdRef = useRef(activeOrderId);
  const prevServiceCardSignalRef = useRef(serviceCardModalSignal);
  const stateItemsRef = useRef(state.items);
  const stateVoucherInforRef = useRef(state.voucher_infor);

  const { data: orderDetails } = useGetOrderDetail(activeOrderId);
  const { mutateAsync: addOrderVouchers } = useAddOrderVouchers();
  const { data: customerVouchers } = useGetCustomerVouchers(state.customer.id, {
    page_size: 20,
    ownership_status: OwnershipStatus.Purchased,
  });

  useEffect(() => {
    if (prevOrderIdRef.current === activeOrderId) return;
    const prevOrderId = prevOrderIdRef.current;
    prevOrderIdRef.current = activeOrderId;
    if (prevOrderId && prevOrderId !== activeOrderId) {
      itemsSet([]);
      voucherInforPatch({ money: [], times: [], combo: [] });
    }
  }, [activeOrderId, itemsSet, voucherInforPatch]);

  useEffect(() => {
    if (serviceCardModalSignal === prevServiceCardSignalRef.current) return;
    prevServiceCardSignalRef.current = serviceCardModalSignal;
    setShowServiceCardsModal(true);
  }, [serviceCardModalSignal]);

  useEffect(() => {
    stateItemsRef.current = state.items;
  }, [state.items]);

  useEffect(() => {
    stateVoucherInforRef.current = state.voucher_infor;
  }, [state.voucher_infor]);

  const hasPurchasedCard = (customerVouchers?.items?.length ?? 0) > 0;
  const customerVoucherMap = useMemo(() => {
    const map = new Map<number, IUsedVoucher>();
    (customerVouchers?.items ?? []).forEach((voucher) => {
      if (typeof voucher.id === "number") {
        map.set(voucher.id, voucher);
      }
    });
    return map;
  }, [customerVouchers]);
  const activeVoucherInfor = state.voucher_infor;
  const usageCardDetails = [
    ...activeVoucherInfor.times.map((entry: any) => ({
      kind: "times" as const,
      entry,
    })),
    ...activeVoucherInfor.combo.map((entry: any) => ({
      kind: "combo" as const,
      entry,
    })),
  ];
  const usageCardCount = usageCardDetails.length;
  const usageOrderItems = useMemo(
    () =>
      buildUsageOrderItems(
        activeVoucherInfor,
        state.voucher,
        customerVoucherMap,
      ),
    [activeVoucherInfor, customerVoucherMap, state.voucher],
  );
  const baseItems = useMemo(
    () =>
      state.items.filter(
        (item) => !(item.type === OrderItemType.Voucher && item.price === 0),
      ),
    [state.items],
  );
  const displayItems = useMemo(
    () => [...baseItems, ...usageOrderItems],
    [baseItems, usageOrderItems],
  );

  useEffect(() => {
    if (orderDetails) {
      const detailOrderId = Number(orderDetails.items?.id ?? 0);
      if (activeOrderId && detailOrderId && detailOrderId !== activeOrderId) {
        return;
      }
      const detailItems =
        orderDetails.items.items ?? orderDetails.items.services ?? [];
      const services = detailItems.map<OrderItem>((service) => {
        const serviceOrderDetailId = Number(service.id ?? 0);
        const serviceRefId = Number(service.ref_id ?? 0);
        const previousItems = stateItemsRef.current;
        const previousItem = previousItems.find(
          (item) => item.orderDetailId === serviceOrderDetailId,
        ) ??
          previousItems.find(
            (item) => item.id === serviceRefId && item.type === service.type,
          );
        return {
          id: serviceRefId,
          orderDetailId: serviceOrderDetailId,
          name: service.name_snapshot || "",
          price: Number(service.unit_price ?? 0),
          quantity: Number(service.qty ?? 0),
          type: service.type as OrderItemType,
          code: service.code || "",
          discountAmount:
            typeof service.discount_amount === "number"
              ? service.discount_amount
              : undefined,
          discountPercent:
            typeof service.discount_percent === "number"
              ? service.discount_percent
              : undefined,
          serviceEmployeeId:
            service.service_employee_id ??
            previousItem?.serviceEmployeeId ??
            undefined,
          serviceEmployeeIds:
            (Array.isArray(service.service_employee_ids)
              ? service.service_employee_ids
              : undefined) ??
            previousItem?.serviceEmployeeIds ??
            undefined,
          serviceEmployeeName:
            service.service_employee_name ??
            previousItem?.serviceEmployeeName ??
            undefined,
          serviceEmployeeNames:
            (Array.isArray(service.service_employee_names)
              ? service.service_employee_names
              : undefined) ??
            previousItem?.serviceEmployeeNames,
          consultantId:
            service.consultant_employee_id ??
            previousItem?.consultantId ??
            undefined,
          consultantName:
            service.consultant_name ?? previousItem?.consultantName ?? undefined,
          salesId:
            service.sales_employee_id ?? previousItem?.salesId ?? undefined,
          salesName: service.sales_name ?? previousItem?.salesName ?? undefined,
          referralId:
            service.referrer_employee_id ??
            previousItem?.referralId ??
            undefined,
          referralName:
            service.referrer_name ?? previousItem?.referralName ?? undefined,
        };
      });

      if (
        buildItemSyncSignature(services) !==
        buildItemSyncSignature(stateItemsRef.current)
      ) {
        itemsSet(services);
      }
      const detailVoucherInfor = orderDetails.items.voucher_infor;
      if (detailVoucherInfor) {
        const nextVoucherInfor = {
          money: detailVoucherInfor.money ?? [],
          times: detailVoucherInfor.times ?? [],
          combo: detailVoucherInfor.combo ?? [],
        };
        if (
          buildVoucherInforSignature(nextVoucherInfor) !==
          buildVoucherInforSignature(stateVoucherInforRef.current)
        ) {
          voucherInforPatch(nextVoucherInfor);
        }
      }
    }
  }, [activeOrderId, itemsSet, orderDetails, voucherInforPatch]);

  const handleAddCardsToOrder = async (payload: {
    selectedCards: ServiceCardSelection[];
    selectedCardIds: string[];
    selectedComboServiceIds: string[];
  }) => {
    const { selectedCards } = payload;

    const timesMap = new Map(
      state.voucher_infor.times.map((entry) => [
        entry.customer_voucher_id,
        {
          ...entry,
          usage_items: entry.usage_items.map((item) => ({ ...item })),
        },
      ]),
    );
    const comboMap = new Map(
      state.voucher_infor.combo.map((entry) => [
        entry.customer_voucher_id,
        {
          ...entry,
          usage_items: entry.usage_items.map((item) => ({ ...item })),
        },
      ]),
    );

    const { vouchersToAdd, touchedTimes, touchedTimeItems, touchedCombo } =
      processSelectedCards(selectedCards, timesMap, comboMap);

    pruneUntouchedEntries(
      timesMap,
      comboMap,
      touchedTimes,
      touchedTimeItems,
      touchedCombo,
    );

    voucherInforPatch({
      times: Array.from(timesMap.values()),
      combo: Array.from(comboMap.values()),
    });

    if (vouchersToAdd.length > 0) {
      addVoucher(vouchersToAdd);
    }

    const { normalizedTimes, normalizedCombo } = buildPayloadComponents(
      timesMap,
      comboMap,
    );

    const missingEmployees = validateMissingEmployees(
      normalizedTimes,
      Array.from(comboMap.values()),
      touchedTimes,
      touchedTimeItems,
      touchedCombo,
    );
    if (missingEmployees.length) {
      toast.error(
        "Vui lòng chọn nhân viên thực hiện cho dịch vụ trong thẻ combo trước khi lưu.",
      );
      return false;
    }

    if (!activeOrderId) return true;

    const finalVoucherInforPayload = {
      ...(normalizedTimes.length
        ? { times: normalizedTimes }
        : activeVoucherInfor.times.length
          ? { times: [] }
          : {}),
      ...(normalizedCombo.length
        ? { combo: normalizedCombo }
        : activeVoucherInfor.combo.length
          ? { combo: [] }
          : {}),
    };

    const currentVoucherInfor = {
      ...(activeVoucherInfor.times.length
        ? { times: normalizeUsageEntries(activeVoucherInfor.times, true) }
        : {}),
      ...(activeVoucherInfor.combo.length
        ? { combo: normalizeUsageEntries(activeVoucherInfor.combo) }
        : {}),
    };
    if (
      JSON.stringify(finalVoucherInforPayload) ===
      JSON.stringify(currentVoucherInfor)
    ) {
      return true;
    }

    try {
      const response = await addOrderVouchers({
        id: activeOrderId,
        data: finalVoucherInforPayload,
      });

      const voucherInfor =
        (response as any)?.items?.data?.voucher_infor ??
        (response as any)?.items?.voucher_infor;
      if (voucherInfor) {
        voucherInforPatch({
          money: voucherInfor.money ?? [],
          times: mergeUsageEntriesWithLocalMetadata(
            voucherInfor.times ?? [],
            Array.from(timesMap.values()),
          ),
          combo: mergeUsageEntriesWithLocalMetadata(
            voucherInfor.combo ?? [],
            Array.from(comboMap.values()),
          ),
        });
      }
      if (vouchersToAdd.length > 0) {
        addVoucher(vouchersToAdd);
      }
      return true;
    } catch (error) {
      toast.error("Lưu thẻ dịch vụ thất bại. Vui lòng thử lại.");
      return false;
    }
  };

  const handleItemEdit = (item: OrderItem) => {
    onEditItem(item);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white">
      {/* Order Information Bar */}
      <div className="flex-shrink-0 px-2 lg:px-2.5 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200">
        <div className={`${contentShellClass} flex flex-wrap items-center gap-2`}>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-600 font-medium">
                Đơn hàng
              </span>
              <div className="flex items-center gap-1.5 px-2 py-1 bg-white border border-blue-200 rounded-md shadow-sm">
                <span className="text-sm font-bold text-blue-600">
                  {state.order.code}
                </span>
                <button className="text-blue-600 hover:text-blue-700 transition-colors">
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-sm">
                <span className="text-white text-xs font-bold">P</span>
              </div>
              <span className="text-sm font-semibold text-gray-800">
                {state.customer.name}
              </span>
              {/* <button className="text-gray-400 hover:text-gray-600 transition-colors">
                <X className="w-4 h-4" />
              </button> */}
            </div>

            <div className="px-2 py-0.5 bg-white border border-blue-200 rounded text-xs font-medium text-blue-600">
              {state.customer.phone_number}
            </div>

            {(hasPurchasedCard || usageCardCount > 0) && (
              <button
                type="button"
                className="inline-flex items-center gap-1 px-2 py-0.5 border border-cyan-200 rounded bg-cyan-50 text-xs font-medium text-cyan-700 hover:bg-cyan-100 transition-colors"
              >
                <CreditCard className="w-3.5 h-3.5 text-cyan-600" />
                Có thẻ dịch vụ
              </button>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2 flex-wrap justify-end">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 shadow-sm">
              <UserCircle className="w-4 h-4 text-gray-500" />
              <span className="text-xs text-gray-600">Thu ngân</span>
              <span className="text-xs font-semibold text-gray-800 whitespace-nowrap">
                {state.order.cashier_name || user?.name}
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs border-gray-300 text-gray-700 hover:text-white bg-transparent"
              onClick={onResetOrder}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden lg:inline ml-1">Bỏ chọn</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto px-2 py-1.5 scrollbar-thin xl:px-3 xl:py-2">
        <div className={`${contentShellClass} pb-[100px]`}>
          <div className="sticky top-0 z-10 mb-1 hidden grid-cols-[minmax(0,1.7fr)_72px_112px_132px_40px] items-center gap-3 rounded-md border border-slate-200 bg-slate-50/95 px-3 py-2 text-[11px] font-semibold text-slate-500 backdrop-blur lg:grid">
            <div>Sản phẩm &amp; dịch vụ</div>
            <div className="text-center">SL</div>
            <div className="text-right">Đơn giá</div>
            <div className="text-right">Thành tiền</div>
            <div className="text-right">Sửa</div>
          </div>

          <div className="grid grid-cols-1 gap-1.5 xl:gap-2">
          {displayItems.map((item, index) => {
            const isVoucherUsage =
              item.type === OrderItemType.Voucher && item.price === 0;
            const isVoucherPurchase =
              item.type === OrderItemType.Voucher && item.price > 0;
            const showServiceEmployee =
              isVoucherUsage || item.type === OrderItemType.ServiceSession;
            const showSalesAssignments =
              item.type === OrderItemType.Product ||
              item.type === OrderItemType.ServiceSession ||
              isVoucherPurchase;
            const lineTotal = (item.price || 0) * (item.quantity || 0);
            const itemDiscount =
              typeof item.discountAmount === "number"
                ? item.discountAmount
                : typeof item.discountPercent === "number"
                  ? (lineTotal * item.discountPercent) / 100
                  : 0;
            const itemDiscountPercent =
              typeof item.discountPercent === "number" && item.discountPercent > 0
                ? item.discountPercent
                : lineTotal > 0 && itemDiscount > 0
                  ? (itemDiscount / lineTotal) * 100
                  : 0;
            const finalTotal = Math.max(0, lineTotal - itemDiscount);
            const serviceEmployeeLabel = item.serviceEmployeeNames?.length
              ? item.serviceEmployeeNames.join(", ")
              : item.serviceEmployeeName
                ? item.serviceEmployeeName
                : item.serviceEmployeeIds?.length
                  ? item.serviceEmployeeIds.map((id) => `#${id}`).join(", ")
                  : typeof item.serviceEmployeeId === "number"
                    ? `#${item.serviceEmployeeId}`
                    : "";

            return (
              <div
                key={`${item.orderDetailId ?? item.id}-${index}`}
                className="group rounded-md border border-gray-200 bg-white shadow-sm transition-all hover:border-blue-300 hover:shadow"
              >
                <div className="grid gap-2.5 px-3 py-2.5 lg:grid-cols-[minmax(0,1.7fr)_72px_112px_132px_40px] lg:items-center lg:gap-3">
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2 lg:block">
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-1 text-sm font-semibold leading-snug text-gray-900">
                          {item.name}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-gray-600">
                          <span>{item.code || "SP001"}</span>
                          <span className="text-[10px] text-gray-300">•</span>
                          <span className="font-medium text-gray-700">
                            {formatCurrencyVND(item.price)}
                          </span>
                          {isVoucherUsage && (
                            <span className="rounded-full border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-blue-700">
                              Thẻ sử dụng
                            </span>
                          )}
                          {isVoucherPurchase && (
                            <span className="rounded-full border border-green-200 bg-green-50 px-1.5 py-0.5 text-[9px] font-semibold text-green-700">
                              Thẻ đang gán
                            </span>
                          )}
                        </div>
                        {item.sourceVoucherName && (
                          <div className="mt-1 text-[10px] text-amber-600">
                            Từ: {item.sourceVoucherName}
                            {item.sourceVoucherCode
                              ? ` (${item.sourceVoucherCode})`
                              : ""}
                          </div>
                        )}

                        {(showServiceEmployee || showSalesAssignments) ? (
                          <div className="mt-2 flex flex-wrap items-center gap-1">
                            {showServiceEmployee && serviceEmployeeLabel && (
                              <span className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] text-red-700">
                                Nhân viên:{" "}
                                <span className="font-semibold break-all">
                                  {serviceEmployeeLabel}
                                </span>
                              </span>
                            )}
                            {showSalesAssignments && (
                              <>
                                {!!item.consultantId && (
                                  <span className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] text-blue-700">
                                    Tư vấn:{" "}
                                    <span className="font-semibold break-all">
                                      {item.consultantName || `#${item.consultantId}`}
                                    </span>
                                  </span>
                                )}
                                {!!item.salesId && (
                                  <span className="inline-flex items-center gap-1 rounded border border-purple-200 bg-purple-50 px-1.5 py-0.5 text-[10px] text-purple-700">
                                    Bán hàng:{" "}
                                    <span className="font-semibold break-all">
                                      {item.salesName || `#${item.salesId}`}
                                    </span>
                                  </span>
                                )}
                                {!!item.referralId && (
                                  <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">
                                    Giới thiệu:{" "}
                                    <span className="font-semibold break-all">
                                      {item.referralName || `#${item.referralId}`}
                                    </span>
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleItemEdit(item)}
                        className="rounded p-1 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 lg:hidden"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5 lg:block lg:rounded-none lg:bg-transparent lg:p-0 lg:text-center">
                    <div className="text-[10px] text-slate-400 lg:hidden">Số lượng</div>
                    <div className="text-[13px] font-semibold text-gray-800">
                      {item.quantity}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5 lg:block lg:rounded-none lg:bg-transparent lg:p-0 lg:text-right">
                    <div className="text-[10px] text-slate-400 lg:hidden">Đơn giá</div>
                    <div className="text-[12px] font-medium text-gray-700">
                      {formatCurrencyVND(item.price)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-md bg-emerald-50/50 px-2 py-1.5 lg:block lg:rounded-none lg:bg-transparent lg:p-0 lg:text-right">
                    <div className="text-[10px] text-slate-400 lg:hidden">Thành tiền</div>
                    <div className="text-sm font-bold text-green-600">
                      {formatCurrencyVND(finalTotal)}
                    </div>
                    {itemDiscount > 0 && (
                      <div className="mt-1 flex justify-end">
                        <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                          -{formatCurrencyVND(itemDiscount)}
                          <span className="text-[9px] text-amber-600">
                            ({formatDiscountPercent(itemDiscountPercent)})
                          </span>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="hidden items-center justify-end lg:flex">
                    <button
                      type="button"
                      onClick={() => handleItemEdit(item)}
                      className="rounded p-1 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      </div>

      <ServiceCardsModal
        open={showServiceCardsModal}
        onOpenChange={(open) => {
          setShowServiceCardsModal(open);
          if (!open) {
            onResetServiceCardPreset?.();
          }
        }}
        selectedCustomer={state.customer as any}
        voucherInfor={activeVoucherInfor}
        onAddToOrder={handleAddCardsToOrder}
        initialStep={serviceCardModalPreset?.step}
        presetCustomerVoucherId={serviceCardModalPreset?.customerVoucherId}
      />
    </div>
  );
};
