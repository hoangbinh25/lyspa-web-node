"use client";

import { useState, type ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, FileText, Wallet } from "lucide-react";
import OrderDetailPanel, {
  type OrderDetailPanelPaymentContext,
} from "@/components/orders/order-detail-panel";
import type { IOrderListItem } from "@/lib/api/order";
import { OrdersList } from "@/components/customer/debt-orders-sheet/orders-list";
import { PaymentsList } from "@/components/customer/debt-orders-sheet/payments-list";
import {
  DebtSummaryCard,
  OrdersSummaryCard,
  PaymentSummaryCard,
} from "@/components/customer/debt-orders-sheet/summary-cards";

type DebtOrdersSheetMode = "debt" | "orders" | "payments" | "custom";

interface DebtOrdersSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debtOrders?: any[];
  items?: any[];
  paymentItems?: any[];
  paymentLoading?: boolean;
  mode?: DebtOrdersSheetMode;
  isLoading?: boolean;
  title?: string;
  customContent?: ReactNode;
  footerContent?: ReactNode;
  contentClassName?: string;
}

export default function DebtOrdersSheet({
  open,
  onOpenChange,
  debtOrders,
  items,
  paymentItems,
  paymentLoading,
  mode = "debt",
  isLoading = false,
  title,
  customContent,
  footerContent,
  contentClassName,
}: DebtOrdersSheetProps) {
  const [activeTab, setActiveTab] = useState<"debt" | "payments">("debt");
  const [selectedOrder, setSelectedOrder] = useState<IOrderListItem | null>(
    null,
  );
  const [selectedPaymentContext, setSelectedPaymentContext] =
    useState<OrderDetailPanelPaymentContext | null>(null);

  const listItems =
    mode === "payments" ? (items ?? []) : (items ?? debtOrders ?? []);
  const paymentList = paymentItems ?? [];
  const isPaymentMode = mode === "payments";
  const isCustomMode = mode === "custom";
  const showOrderDetails = mode !== "payments";
  const showPaymentTab = mode === "debt";
  const isPaymentLoading = paymentLoading ?? false;

  // Calculate total debt
  const totalDebt =
    mode === "debt"
      ? listItems.reduce((sum, order) => {
          const grandTotal = Number(order?.grand_total || 0);
          const paidTotal = Number(order?.paid_total || 0);
          const debtRemaining =
            order.debt_remaining ?? Math.max(0, grandTotal - paidTotal);
          return sum + debtRemaining;
        }, 0)
      : 0;

  const totalPaid = paymentList.reduce((sum, payment) => {
    return sum + Number(payment?.amount || 0);
  }, 0);
  const totalPaidStandalone = listItems.reduce((sum, payment) => {
    return sum + Number(payment?.amount || 0);
  }, 0);

  const calcPaymentAverages = (payments: any[]) => {
    const safePayments = Array.isArray(payments) ? payments : [];
    const count = safePayments.length;
    const totalAmount = safePayments.reduce((sum, payment) => sum + Number(payment?.amount || 0), 0);
    const averageAmount = count > 0 ? totalAmount / count : null;

    if (count < 2) {
      return { averageCycleDays: null, averageAmount };
    }

    const uniqueDayTimestamps = Array.from(
      new Set(
        safePayments
          .map((payment) => {
            const date = new Date(payment.payment_date || payment.created_date || "");
            if (Number.isNaN(date.getTime())) return null;
            date.setHours(0, 0, 0, 0);
            return date.getTime();
          })
          .filter((time): time is number => time !== null && Number.isFinite(time) && time > 0),
      ),
    ).sort((a, b) => a - b);
    if (uniqueDayTimestamps.length < 2) {
      return { averageCycleDays: null, averageAmount };
    }

    const dayMs = 86_400_000;
    const totalDays = Math.max(
      0,
      (uniqueDayTimestamps[uniqueDayTimestamps.length - 1] - uniqueDayTimestamps[0]) / dayMs,
    );
    const averageCycleDays = totalDays / (uniqueDayTimestamps.length - 1);
    return { averageCycleDays, averageAmount };
  };

  const paymentAverages = calcPaymentAverages(paymentList);
  const paymentAveragesStandalone = calcPaymentAverages(listItems);

  const orderTotals = listItems.reduce(
    (acc, order) => {
      const grandTotal = Number(order?.grand_total || 0);
      const paidTotal = Number(order?.paid_total || 0);
      const debtRemaining =
        order.debt_remaining ?? Math.max(0, grandTotal - paidTotal);
      acc.totalAmount += grandTotal;
      acc.totalDebt += debtRemaining;
      return acc;
    },
    { totalAmount: 0, totalDebt: 0 },
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
  };

  const handleViewOrder = (order: any) => {
    if (!order || (order.order_id == null && order.id == null)) {
      return;
    }
    setSelectedPaymentContext(null);
    setSelectedOrder(order);
  };

  const handleSelectOrderId = (
    orderId: number,
    orderCode?: string,
    paymentContext?: OrderDetailPanelPaymentContext,
  ) => {
    setSelectedPaymentContext(paymentContext ?? null);
    setSelectedOrder({
      order_id: orderId,
      id: orderId,
      code: orderCode,
    } as IOrderListItem);
  };

  const sheetTitle =
    title ||
    (mode === "debt"
      ? "Đơn hàng còn nợ"
      : mode === "orders"
        ? "Đơn hàng"
        : "Lịch sử trả nợ");

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          className={
            contentClassName || "sm:max-w-xl overflow-y-auto bg-gray-50 p-3"
          }
        >
          <SheetHeader className="mb-3">
            <SheetTitle className="text-[16px] font-bold text-gray-900 flex items-center gap-2">
              <AlertCircle
                className={`w-5 h-5 ${
                  mode === "payments"
                    ? "text-blue-600"
                    : mode === "custom"
                      ? "text-slate-600"
                      : "text-red-600"
                }`}
              />
              {sheetTitle}
            </SheetTitle>
          </SheetHeader>

          {isCustomMode ? (
            customContent || (
              <div className="text-center py-8 text-gray-500">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-medium">Không có dữ liệu</p>
              </div>
            )
          ) : (
            <>
          {showPaymentTab ? (
            <Tabs
              value={activeTab}
              onValueChange={(value) =>
                setActiveTab(value as "debt" | "payments")
              }
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 mb-3 bg-gray-100 p-1 rounded-lg">
                <TabsTrigger
                  value="debt"
                  className="flex items-center gap-1.5 data-[state=active]:bg-white data-[state=active]:text-red-600 data-[state=active]:shadow-sm rounded-md text-[12px] font-medium"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Đơn còn nợ ({listItems.length})
                </TabsTrigger>
                <TabsTrigger
                  value="payments"
                  className="flex items-center gap-1.5 data-[state=active]:bg-white data-[state=active]:text-emerald-600 data-[state=active]:shadow-sm rounded-md text-[12px] font-medium"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  Lịch sử trả ({paymentList.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="debt">
                <DebtSummaryCard
                  totalDebt={totalDebt}
                  orderCount={listItems.length}
                  formatCurrency={formatCurrency}
                />

                {isLoading ? (
                  <div className="text-center py-8 text-gray-500">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
                    <p className="text-xs">Đang tải...</p>
                  </div>
                ) : listItems.length > 0 ? (
                  <OrdersList
                    orders={listItems}
                    mode="debt"
                    showOrderDetails={showOrderDetails}
                    formatCurrency={formatCurrency}
                    onSelectOrder={handleViewOrder}
                  />
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm font-medium">Không có đơn nợ</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="payments">
                <PaymentSummaryCard
                  totalPaid={totalPaid}
                  paymentCount={paymentList.length}
                  averageCycleDays={paymentAverages.averageCycleDays}
                  averageAmount={paymentAverages.averageAmount}
                  formatCurrency={formatCurrency}
                />

                {isPaymentLoading ? (
                  <div className="text-center py-8 text-gray-500">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600 mx-auto mb-2"></div>
                    <p className="text-xs">Đang tải lịch sử thanh toán...</p>
                  </div>
                ) : paymentList.length > 0 ? (
                  <PaymentsList
                    payments={paymentList}
                    formatCurrency={formatCurrency}
                    onSelectOrderId={handleSelectOrderId}
                  />
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Wallet className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm font-medium">Chưa có lịch sử thanh toán</p>
                    <p className="text-xs text-gray-400 mt-1">Các khoản thanh toán sẽ hiển thị tại đây</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          ) : isLoading ? (
            <div className="text-center py-8 text-gray-500">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-xs">Đang tải...</p>
            </div>
          ) : listItems.length > 0 ? (
            isPaymentMode ? (
              <>
                <PaymentSummaryCard
                  totalPaid={totalPaidStandalone}
                  paymentCount={listItems.length}
                  averageCycleDays={paymentAveragesStandalone.averageCycleDays}
                  averageAmount={paymentAveragesStandalone.averageAmount}
                  formatCurrency={formatCurrency}
                />
                <PaymentsList
                  payments={listItems}
                  formatCurrency={formatCurrency}
                  onSelectOrderId={handleSelectOrderId}
                />
              </>
            ) : (
              <>
                {mode === "orders" && (
                  <OrdersSummaryCard
                    totalAmount={orderTotals.totalAmount}
                    totalDebt={orderTotals.totalDebt}
                    orderCount={listItems.length}
                    formatCurrency={formatCurrency}
                  />
                )}
                <OrdersList
                  orders={listItems}
                  mode={mode === "orders" ? "orders" : "debt"}
                  showOrderDetails={showOrderDetails}
                  formatCurrency={formatCurrency}
                  onSelectOrder={handleViewOrder}
                />
              </>
            )
          ) : (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm font-medium">
                {isPaymentMode ? "Không có lịch sử thanh toán" : "Không có đơn hàng"}
              </p>
            </div>
              )}
            </>
          )}

          {footerContent && <SheetFooter>{footerContent}</SheetFooter>}
        </SheetContent>
      </Sheet>

      {/* Order Detail Modal */}
      {selectedOrder &&
        (selectedOrder.order_id != null || selectedOrder.id != null) && (
          <OrderDetailPanel
            order={selectedOrder}
            selectedPaymentContext={selectedPaymentContext}
            onClose={() => {
              setSelectedOrder(null);
              setSelectedPaymentContext(null);
            }}
          />
        )}
    </>
  );
}
