"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Search,
  Users,
  DollarSign,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useOrderCompleted, usePaymentHistory } from "@/queries/order";
import { DebtStatus, OrderStatus } from "@/lib/types/enum";
import DebtOrdersSheet from "@/components/customer/debt-orders-sheet";
import { DateInputPicker } from "@/components/ui/date-input-picker"; // Import DateInputPicker

interface CustomerStatisticsProps {
  onBack: () => void;
}

export function CustomerStatistics({ onBack }: CustomerStatisticsProps) {
  const [activeTab, setActiveTab] = useState<"spending" | "debt">("spending");

  // Filters
  const [textSearch, setTextSearch] = useState("");
  const [branchId, setBranchId] = useState<string>("");
  const [fromDate, setFromDate] = useState<Date | null>(null);
  const [toDate, setToDate] = useState<Date | null>(null);
  const [dateMode, setDateMode] = useState<"order_date" | "payment_date">(
    "order_date",
  );
  const [sortBy, setSortBy] = useState<"amount" | "date" | "name">("amount");
  const [isDescending, setIsDescending] = useState(true);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailMode, setDetailMode] = useState<"spending" | "debt">("spending");
  const [detailPageIndex, setDetailPageIndex] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const pageSize = 20;
  const detailPageSize = 10;
  const [spendingSummary, setSpendingSummary] = useState({
    totalCount: 0,
    totalAmount: 0,
    totalPaid: 0,
    loading: true,
  });
  const [debtSummary, setDebtSummary] = useState({
    totalCount: 0,
    totalAmount: 0,
    loading: true,
  });

  const SpendingTable = useMemo(
    () =>
      dynamic(
        () =>
          import("./customer-statistics/spending-table").then(
            (mod) => mod.CustomerSpendingTable,
          ),
        {
          loading: () => (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              Đang tải dữ liệu...
            </div>
          ),
        },
      ),
    [],
  );
  const DebtTable = useMemo(
    () =>
      dynamic(
        () =>
          import("./customer-statistics/debt-table").then(
            (mod) => mod.CustomerDebtTable,
          ),
        {
          loading: () => (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              Đang tải dữ liệu...
            </div>
          ),
        },
      ),
    [],
  );

  const detailStatuses = [OrderStatus.Completed, OrderStatus.Pending];
  const detailFilter = {
    customer_id: selectedCustomer?.id,
    page_index: detailPageIndex,
    page_size: detailPageSize,
    statuses: detailStatuses,
    branch_id: branchId ? Number(branchId) : undefined,
    from_date: fromDate ? fromDate.toISOString() : undefined,
    to_date: toDate ? toDate.toISOString() : undefined,
  };

  const { data: orderHistory, isLoading: orderHistoryLoading } =
    useOrderCompleted(detailFilter);

  const { data: debtOrdersData, isLoading: debtOrdersLoading } =
    useOrderCompleted({
      ...detailFilter,
      debt_status: DebtStatus.Yes,
    });

  const { data: paymentHistory, isLoading: paymentHistoryLoading } =
    usePaymentHistory({
      customer_id: selectedCustomer?.id,
      page_index: detailPageIndex,
      page_size: detailPageSize,
    });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN").format(amount) + " đ";
  };

  const currentSummary = activeTab === "spending" ? spendingSummary : debtSummary;
  const totalGrand = spendingSummary.totalAmount;
  const totalPaid = spendingSummary.totalPaid;
  const totalDebt = debtSummary.totalAmount;
  const totalAmount = activeTab === "spending" ? totalGrand : totalDebt;
  const averageAmount =
    currentSummary.totalCount > 0
      ? formatCurrency(Math.round(totalAmount / currentSummary.totalCount))
      : "0 đ";
  const orderItems =
    (orderHistory as any)?.items ?? (orderHistory as any)?.data ?? [];
  const debtOrders = debtOrdersData?.items ?? [];
  const paymentItems = paymentHistory?.items ?? [];

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100">
      <div className="bg-white/90 backdrop-blur-md px-4 py-2.5 md:px-6 md:py-3 flex-shrink-0 shadow-sm border-b border-slate-200">
        <div className="flex flex-col gap-2 max-w-screen-2xl mx-auto md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="bg-slate-100 p-1.5 rounded-md">
                <BarChart3 className="w-4.5 h-4.5 text-slate-700" />
              </div>
              <h1 className="text-base md:text-lg font-semibold text-slate-800">
                Thống kê khách hàng
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 p-4 md:p-5">
        <div className="max-w-screen-2xl mx-auto space-y-3.5">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as "spending" | "debt")}
            className="w-full"
          >
            <div className="rounded-2xl border border-slate-200 bg-white/80 shadow-sm overflow-hidden">
              <div className="p-3 md:p-4 bg-slate-50/80 border-b border-slate-200">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-2">
                      <div className="bg-blue-50 p-1.5 rounded-md">
                        <Users className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="leading-tight">
                        <p className="text-[11px] font-medium text-slate-500">
                          Tổng KH
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          {currentSummary.totalCount || 0}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`flex items-center gap-2 bg-white border rounded-lg px-2.5 py-2 ${
                        activeTab === "spending"
                          ? "border-emerald-200"
                          : "border-rose-200"
                      }`}
                    >
                      <div
                        className={`p-1.5 rounded-md ${activeTab === "spending" ? "bg-emerald-50" : "bg-rose-50"}`}
                      >
                        {activeTab === "spending" ? (
                          <TrendingUp className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-rose-600" />
                        )}
                      </div>
                      <div className="leading-tight">
                        <p className="text-[11px] font-medium text-slate-500">
                          Tổng{" "}
                          {activeTab === "spending" ? "chi tiêu" : "công nợ"}
                        </p>
                        <p
                          className={`text-sm font-semibold ${
                            activeTab === "spending"
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {formatCurrency(totalAmount)}
                        </p>
                      </div>
                    </div>
                    {activeTab === "spending" && (
                      <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-lg px-2.5 py-2">
                        <div className="bg-emerald-50 p-1.5 rounded-md">
                          <DollarSign className="w-4 h-4 text-emerald-600" />
                        </div>
                        <div className="leading-tight">
                          <p className="text-[11px] font-medium text-slate-500">
                            Chi tiêu thực tế
                          </p>
                          <p className="text-sm font-semibold text-emerald-600">
                            {formatCurrency(totalPaid)}
                          </p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-2">
                      <div className="bg-slate-100 p-1.5 rounded-md">
                        <DollarSign className="w-4 h-4 text-slate-700" />
                      </div>
                      <div className="leading-tight">
                        <p className="text-[11px] font-medium text-slate-500">
                          Trung bình / KH
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          {averageAmount}
                        </p>
                      </div>
                    </div>
                  </div>

                  <TabsList className="ml-auto grid w-full max-w-[220px] grid-cols-2 bg-white h-9 p-1 rounded-lg border border-slate-200">
                    <TabsTrigger
                      value="spending"
                      className="flex items-center justify-center gap-2 text-xs font-semibold rounded-md data-[state=active]:bg-emerald-500 data-[state=active]:text-white data-[state=active]:shadow-sm transition-all"
                    >
                      <TrendingUp className="w-4 h-4" />
                      Chi tiêu
                    </TabsTrigger>
                    <TabsTrigger
                      value="debt"
                      className="flex items-center justify-center gap-2 text-xs font-semibold rounded-md data-[state=active]:bg-rose-500 data-[state=active]:text-white data-[state=active]:shadow-sm transition-all"
                    >
                      <TrendingDown className="w-4 h-4" />
                      Công nợ
                    </TabsTrigger>
                  </TabsList>
                </div>

                {activeTab === "spending" && (
                  <p className="text-xs text-slate-500 mt-2">
                    Chi tiêu chỉ tính từ đơn hàng đã hoàn thành (Completed) hoặc
                    đã thanh toán nhưng còn nợ (Pending). Paid total được cap
                    theo từng đơn: paid_total = min(paid_total, grand_total).
                  </p>
                )}
              </div>

              <div className="p-3 bg-white/70 border-b border-slate-200">
                <div className="flex flex-wrap items-start gap-2.5">
                  {/* Search */}
                  <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-lg p-2 flex-1 min-w-[320px]">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        placeholder="Tìm kiếm khách hàng..."
                        value={textSearch}
                        onChange={(e) => {
                          setTextSearch(e.target.value);
                        }}
                        className="h-9 pl-10 bg-white border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-md shadow-sm w-full"
                      />
                    </div>

                    {/* Date range */}
                    <DateInputPicker
                      value={fromDate}
                      onChange={(value) => {
                        setFromDate(value);
                      }}
                      placeholder="Từ ngày"
                      inputClassName="h-9 bg-white border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-md shadow-sm text-sm w-[140px]"
                      className="gap-0"
                    />

                    <DateInputPicker
                      value={toDate}
                      onChange={(value) => {
                        setToDate(value);
                      }}
                      placeholder="Đến ngày"
                      inputClassName="h-9 bg-white border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-md shadow-sm text-sm w-[140px]"
                      className="gap-0"
                    />

                    {/* Date mode */}
                    <Select
                      value={dateMode}
                      onValueChange={(v: any) => {
                        setDateMode(v);
                      }}
                    >
                      <SelectTrigger className="h-9 bg-white border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-md shadow-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-lg">
                        <SelectItem value="order_date">
                          Ngày đặt hàng
                        </SelectItem>
                        <SelectItem value="payment_date">
                          Ngày thanh toán
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Sort options */}
                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg p-2 ml-auto">
                    <Select
                      value={sortBy}
                      onValueChange={(v: any) => {
                        setSortBy(v);
                      }}
                    >
                      <SelectTrigger className="h-9 bg-white border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-md shadow-sm min-w-[150px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-lg">
                        <SelectItem value="amount">Theo số tiền</SelectItem>
                        <SelectItem value="date">Theo ngày</SelectItem>
                        <SelectItem value="name">Theo tên</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsDescending(!isDescending);
                      }}
                      className={`h-9 px-3 rounded-md font-medium transition-all ${
                        isDescending
                          ? "bg-slate-700 text-white border-slate-700 hover:bg-slate-800"
                          : "bg-slate-200 text-slate-700 border-slate-200 hover:bg-slate-300"
                      }`}
                    >
                      {isDescending ? (
                        <ArrowDownWideNarrow className="w-4 h-4" />
                      ) : (
                        <ArrowUpWideNarrow className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
              <div className="max-h-[calc(100vh-320px)] overflow-auto">
                <TabsContent value="spending" className="m-0">
                  <SpendingTable
                    filters={{
                      textSearch,
                      branchId,
                      fromDate,
                      toDate,
                      dateMode,
                      sortBy,
                      isDescending,
                    }}
                    pageSize={pageSize}
                    onSummaryChange={setSpendingSummary}
                    onSelectCustomer={(customer) => {
                      setSelectedCustomer(customer);
                      setDetailMode("spending");
                      setDetailPageIndex(1);
                      setDetailOpen(true);
                    }}
                  />
                </TabsContent>

                <TabsContent value="debt" className="m-0">
                  <DebtTable
                    filters={{
                      textSearch,
                      branchId,
                      fromDate,
                      toDate,
                      dateMode,
                      sortBy,
                      isDescending,
                    }}
                    pageSize={pageSize}
                    onSummaryChange={setDebtSummary}
                    onSelectCustomer={(customer) => {
                      setSelectedCustomer(customer);
                      setDetailMode("debt");
                      setDetailPageIndex(1);
                      setDetailOpen(true);
                    }}
                  />
                </TabsContent>
              </div>
            </div>
          </Tabs>
        </div>
      </div>

      <DebtOrdersSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        debtOrders={detailMode === "debt" ? debtOrders : []}
        items={detailMode === "spending" ? orderItems : undefined}
        paymentItems={detailMode === "debt" ? paymentItems : []}
        paymentLoading={detailMode === "debt" ? paymentHistoryLoading : false}
        mode={detailMode === "spending" ? "orders" : "debt"}
        isLoading={
          detailMode === "spending" ? orderHistoryLoading : debtOrdersLoading
        }
        title={
          detailMode === "spending"
            ? `Đơn hàng của ${selectedCustomer?.name || "khách hàng"}`
            : `Công nợ của ${selectedCustomer?.name || "khách hàng"}`
        }
        contentClassName="sm:max-w-2xl overflow-y-auto bg-white p-4"
        footerContent={
          (detailMode === "spending" ? orderHistory : debtOrdersData)
            ?.total_pages > 1 ? (
            <div className="flex items-center justify-between pt-4 text-sm text-slate-600">
              <span>
                Trang{" "}
                {
                  (detailMode === "spending" ? orderHistory : debtOrdersData)
                    ?.page_index
                }{" "}
                /{" "}
                {
                  (detailMode === "spending" ? orderHistory : debtOrdersData)
                    ?.total_pages
                }
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 px-3 text-sm font-medium bg-white hover:bg-blue-50 border-slate-300 disabled:opacity-50 rounded-md shadow-sm"
                  disabled={detailPageIndex === 1}
                  onClick={() =>
                    setDetailPageIndex((prev) => Math.max(1, prev - 1))
                  }
                >
                  Trang trước
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 px-3 text-sm font-medium bg-white hover:bg-blue-50 border-slate-300 disabled:opacity-50 rounded-md shadow-sm"
                  disabled={
                    detailPageIndex ===
                    (detailMode === "spending" ? orderHistory : debtOrdersData)
                      ?.total_pages
                  }
                  onClick={() => setDetailPageIndex((prev) => prev + 1)}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          ) : null
        }
      />
    </div>
  );
}
