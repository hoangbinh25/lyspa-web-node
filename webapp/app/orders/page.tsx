"use client";

import OrderDetailPanel from "@/components/orders/order-detail-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DateRangePicker } from "@/components/ui/date-range";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IOrderListItem, IOrderSearchParams } from "@/lib/api/order";
import {
  DebtStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/lib/types/enum";
import { getDateTime } from "@/lib/utils/time";
import { useBranch } from "@/contexts/branch-context";
import { useGetBranchList } from "@/queries/branches";
import { useExportOrderData, useGetOrderList, useOrderOverview } from "@/queries/order";
import { toast } from "sonner";
import {
  BarChart3,
  Calendar,
  ChevronDown,
  Edit,
  Search,
  ShoppingCart,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";

/** Page */
export default function OrdersPage() {
  const router = useRouter();
  const [selectedOrder, setSelectedOrder] = useState<IOrderListItem | null>(
    null
  );
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [showInsights, setShowInsights] = useState(false);
  const { selectedBranchId } = useBranch();

  const { data: overview, isLoading: isLoadingOverview } = useOrderOverview({
    branch_id: selectedBranchId ?? undefined,
  });
  const { data: branchData } = useGetBranchList({ page_size: 50, page_index: 1 });

  const [searchParams, setSearchParams] = useState<Partial<IOrderSearchParams>>(
    {
      page_size: 20,
      text_search: "",
      statuses: undefined,
      branch_id: selectedBranchId ?? undefined,
    }
  );
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [filterForm, setFilterForm] = useState({
    customer_id: "",
    order_code: "",
    customer_phone: "",
    payment_status: "all",
    debt_status: "all",
    method: "all",
    branch_id: selectedBranchId ? String(selectedBranchId) : "current",
  });

  useEffect(() => {
    setSearchParams((prev) => ({
      ...prev,
      branch_id: selectedBranchId ?? undefined,
      page_index: 1,
    }));
    setFilterForm((prev) => ({
      ...prev,
      branch_id: selectedBranchId ? String(selectedBranchId) : "current",
    }));
  }, [selectedBranchId]);

  const {
    data: orders,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching,
  } = useGetOrderList(searchParams);
  const { mutate: exportOrder, isPending: isExportingOrder } = useExportOrderData();

  const flattenOrders: IOrderListItem[] = useMemo(
    () => orders?.pages?.flatMap((p) => p.items) ?? [],
    [orders]
  );
  const isEmptyState = !isLoading && !isFetching && flattenOrders.length === 0;
  const branchOptions = useMemo(
    () =>
      branchData?.pages.flatMap((page) =>
        page.items.map((branch) => ({
          id: branch.id,
          name:
            ("branch_name" in branch ? branch.branch_name : undefined) ||
            ("branchName" in branch ? branch.branchName : undefined) ||
            "",
        }))
      ) ?? [],
    [branchData]
  );

  // Stats demo (thay bằng dữ liệu thật nếu có)
  const orderStats = overview?.items || {
    total_orders: 0,
    completed_orders: 0,
    processing_orders: 0,
    cancelled_orders: 0,
    pending_payment_orders: 0,
    total_debt: 0,
    revenue: 0,
    completed_rate: 0,
  };

  // LOAD MORE
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!loadMoreRef.current) return;
    const el = loadMoreRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { root: null, rootMargin: "600px 0px 600px 0px", threshold: 0 }
    );
    io.observe(el);
    return () => io.unobserve(el);
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  // Format
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("vi-VN").format(amount) + " ₫";

  // Chọn tất cả theo danh sách hiển thị
  const handleSelectAll = () => {
    if (selectedOrders.length === flattenOrders.length) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(flattenOrders.map((o) => String(o.id)));
    }
  };

  // Chọn từng đơn
  const handleOrderSelect = (orderId: string) => {
    setSelectedOrders((prev) =>
      prev.includes(orderId)
        ? prev.filter((id) => id !== orderId)
        : [...prev, orderId]
    );
  };

  // Debounce search
  useEffect(() => {
    const tid = setTimeout(() => {
      setSearchParams((s) => ({
        ...s,
        text_search: searchTerm || "",
        page_index: 1,
      }));
    }, 300);
    return () => clearTimeout(tid);
  }, [searchTerm]);

  const normalizeNumber = (value: string | number | undefined) => {
    const num = typeof value === "string" ? Number(value.trim()) : Number(value);
    return Number.isFinite(num) ? num : undefined;
  };

  const applyFilters = () => {
    setSearchParams((prev) => ({
      ...prev,
      page_index: 1,
      customer_id: normalizeNumber(filterForm.customer_id),
      order_code: filterForm.order_code.trim() || undefined,
      customer_phone: filterForm.customer_phone.trim() || undefined,
      payment_status: filterForm.payment_status !== "all"
        ? Number(filterForm.payment_status)
        : undefined,
      debt_status: filterForm.debt_status !== "all"
        ? Number(filterForm.debt_status)
        : undefined,
      method: filterForm.method !== "all" ? Number(filterForm.method) : undefined,
      branch_id:
        filterForm.branch_id && filterForm.branch_id !== "current"
          ? Number(filterForm.branch_id)
          : selectedBranchId ?? undefined,
    }));
    setIsFilterOpen(false);
  };

  const handleExportOrders = () => {
    exportOrder(
      { branch_id: selectedBranchId ?? undefined },
      {
        onSuccess: (data) => {
          const url = data.file_url || data.url;
          if (url) {
            window.open(url, "_blank");
            return;
          }
          toast.error("Không tìm thấy link file Excel.");
        },
      }
    );
  };

  const resetFilters = () => {
    setFilterForm({
      customer_id: "",
      order_code: "",
      customer_phone: "",
      payment_status: "all",
      debt_status: "all",
      method: "all",
      branch_id: selectedBranchId ? String(selectedBranchId) : "current",
    });
    setSearchParams((prev) => ({
      ...prev,
      customer_id: undefined,
      order_code: undefined,
      customer_phone: undefined,
      payment_status: undefined,
      debt_status: undefined,
      method: undefined,
      branch_id: selectedBranchId ?? undefined,
      page_index: 1,
    }));
  };

  // Segmented item helper
  const SegItem = ({
    value,
    label,
    count,
    active,
    onClick,
    color = "default",
  }: {
    value: string;
    label: string;
    count?: number | string;
    active: boolean;
    onClick: () => void;
    color?: "default" | "emerald" | "amber" | "red" | "blue";
  }) => {
    const activeCls =
      color === "emerald"
        ? "bg-emerald-600 text-white"
        : color === "amber"
          ? "bg-amber-600 text-white"
          : color === "red"
            ? "bg-red-600 text-white"
            : color === "blue"
              ? "bg-blue-600 text-white"
              : "bg-slate-900 text-white";

    const base =
      "h-8 px-3 rounded-md text-sm transition-colors whitespace-nowrap flex items-center";
    return (
      <button
        type="button"
        onClick={onClick}
        className={
          base +
          " " +
          (active
            ? activeCls
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100")
        }
        aria-pressed={active}
      >
        {label}
        {typeof count !== "undefined" && (
          <span
            className={
              "ml-2 inline-flex items-center justify-center rounded px-1.5 text-xs " +
              (active
                ? "bg-white/15 text-white"
                : "bg-slate-200 text-slate-700")
            }
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  const getStatusBadge = (status: number) => {
    switch (status) {
      case OrderStatus.Completed:
        return (
          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-xs">
            Hoàn thành
          </Badge>
        );
      case OrderStatus.Processing:
        return (
          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 text-xs">
            Đang thực hiện
          </Badge>
        );
      case OrderStatus.Canceled:
        return (
          <Badge className="bg-red-100 text-red-700 hover:bg-red-100 text-xs">
            Bị hủy
          </Badge>
        );
      case OrderStatus.Pending:
        return (
          <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 text-xs">
            Chưa hoàn thành nợ
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="text-xs">
            {status}
          </Badge>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ===== Unified Control Bar (Search + Date + Status Segmented + Actions) ===== */}
      <div className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          {/* Tiêu đề gọn */}
          <div className="shrink-0 pr-1">
            <h1 className="text-base font-semibold text-slate-900">Đơn hàng</h1>
          </div>

          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Tìm theo mã, tên khách, SĐT…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-8 border-slate-300 bg-white pl-10 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* Date range (giữ chỗ)
          <div className="hidden md:flex items-center gap-2 bg-slate-50 rounded-lg px-3 h-9 border border-slate-200">
            <Calendar className="h-4 w-4 text-slate-400" />
            <input
              className="bg-transparent outline-none text-sm placeholder:text-slate-400 w-44"
              placeholder="01-06-2025 → 31-08-2025"
              readOnly
            />
          </div> */}

          <DateRangePicker
            value={dateRange}
            onChange={(next) => {
              setDateRange(next);
              setSearchParams((prev) => ({
                ...prev,
                from_date: next?.from ? format(next.from, "yyyy-MM-dd") : undefined,
                to_date: next?.to ? format(next.to, "yyyy-MM-dd") : undefined,
                page_index: 1,
              }));
            }}
            buttonClassName="h-8 min-h-8 border-slate-300 px-3 text-sm"
          />

          {/* Status select */}
          <div className="hidden lg:flex items-center gap-2">
            <Select
              value={
                searchParams.statuses?.length === 1
                  ? searchParams.statuses[0].toString()
                  : "all"
              }
              onValueChange={(value) =>
                setSearchParams((s) => ({
                  ...s,
                  statuses: value === "all" ? undefined : [Number(value)],
                  page_index: 1,
                }))
              }
            >
              <SelectTrigger className="h-8 w-[190px] border-slate-300 bg-white text-sm">
                <SelectValue placeholder="Tất cả trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  Tất cả ({orderStats.total_orders})
                </SelectItem>
                <SelectItem value={OrderStatus.Completed.toString()}>
                  Hoàn thành ({orderStats.completed_orders})
                </SelectItem>
                <SelectItem value={OrderStatus.Processing.toString()}>
                  Đang thực hiện ({orderStats.processing_orders})
                </SelectItem>
                <SelectItem value={OrderStatus.Canceled.toString()}>
                  Đã hủy ({orderStats.cancelled_orders})
                </SelectItem>
                <SelectItem value={OrderStatus.Pending.toString()}>
                  Chờ thanh toán ({orderStats.pending_payment_orders})
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quick actions */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowInsights((s) => !s)}
              className="h-8 gap-2 border-slate-300 px-3 text-xs text-slate-600 hover:bg-slate-50"
            >
              Thống kê nhanh
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showInsights ? "rotate-180" : ""}`}
              />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsFilterOpen(true)}
              className="h-8 border-slate-300 px-3 text-xs hover:bg-slate-50"
            >
              Bộ lọc
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isExportingOrder}
              className="h-8 border-slate-300 px-3 text-xs hover:bg-slate-50"
              onClick={handleExportOrders}
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              {isExportingOrder ? "Đang xuất..." : "Xuất Excel"}
            </Button>
            {/* <Button className="bg-emerald-600 hover:bg-emerald-700 h-9 text-sm shadow-sm">
              <FileText className="h-4 w-4 mr-2" />
              Tạo đơn
            </Button> */}
          </div>
        </div>

        {/* Insights (có thể thu gọn) */}
        <div className={`px-4 ${showInsights ? "pb-2" : "pb-0"}`}>
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ${showInsights
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
              }`}
          >
            <div className="overflow-hidden">
              <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
                <StatCard
                  title="Tổng đơn"
                  value={orderStats.total_orders.toLocaleString("vi-VN")}
                  icon={<BarChart3 className="h-3.5 w-3.5 text-slate-400" />}
                />
                <StatCard
                  title="Hoàn thành"
                  value={orderStats.completed_orders.toLocaleString("vi-VN")}
                  tone="emerald"
                  sub={`${(
                    (orderStats.completed_orders / orderStats.total_orders) *
                    100
                  ).toFixed(1)}%`}
                  icon={<TrendingUp className="h-3.5 w-3.5 text-emerald-500" />}
                />
                <StatCard
                  title="Đang thực hiện"
                  value={orderStats.processing_orders.toLocaleString("vi-VN")}
                  tone="amber"
                />
                <StatCard
                  title="Đã hủy"
                  value={orderStats.cancelled_orders.toLocaleString("vi-VN")}
                  tone="red"
                  icon={<TrendingDown className="h-3.5 w-3.5 text-red-500" />}
                />
                <StatCard
                  title="Chờ thanh toán"
                  value={orderStats.pending_payment_orders.toLocaleString("vi-VN")}
                  tone="blue"
                />
                <StatCard
                  title="Tổng nợ"
                  value={formatCurrency(orderStats.total_debt)}
                  tone="rose"
                />
                <StatCard
                  title="Doanh thu"
                  value={formatCurrency(orderStats.revenue)}
                  tone="emerald"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bảng */}
      <div
        className={`flex-1 transition-all duration-300`}
      >
        <div className="p-4">
          {/* Thanh công cụ nhỏ trên bảng (chỉ hiển thị khi có chọn) */}
          {selectedOrders.length > 0 && (
            <div className="mb-3 flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <span className="text-sm text-slate-700">
                Đã chọn{" "}
                <span className="font-medium">{selectedOrders.length}</span> đơn
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-amber-700 border-amber-200 hover:bg-amber-100"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Hủy
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-red-600 border-red-200 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Xóa
                </Button>
              </div>
            </div>
          )}

          {isEmptyState ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10">
              <div className="max-w-xl mx-auto text-center">
                <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-emerald-50 to-blue-50 flex items-center justify-center border border-emerald-100">
                  <ShoppingCart className="h-10 w-10 text-emerald-500" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-slate-900">
                  Chưa có đơn hàng nào
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Khi phát sinh đơn mới, danh sách sẽ hiển thị tại đây. Bạn có
                  thể tạo đơn trực tiếp từ màn hình thu ngân.
                </p>
                <div className="mt-6 flex items-center justify-center gap-3">
                  <Button
                    onClick={() => router.push("/cashier")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Tạo đơn mới
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setIsFilterOpen(true)}
                    className="border-slate-300"
                  >
                    Lọc dữ liệu
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="w-12 px-4 py-3">
                      <Checkbox
                        checked={
                          flattenOrders.length > 0 &&
                          selectedOrders.length === flattenOrders.length
                        }
                        onCheckedChange={handleSelectAll}
                        className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Mã đơn
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Khách hàng
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Ngày tạo
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Cập nhật lúc
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Người lập
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Tổng tiền
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Đã trả
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Còn nợ
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Trạng thái
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Thao tác
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {flattenOrders.map((order) => (
                    <tr
                      key={order?.id}
                      className={`hover:bg-slate-50 cursor-pointer transition-colors ${selectedOrder?.id === order?.id
                        ? "bg-emerald-50 border-l-2 border-emerald-500"
                        : ""
                        }`}
                      onClick={() => setSelectedOrder(order)}
                    >
                      <td
                        className="px-4 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={selectedOrders.includes(String(order?.id))}
                          onCheckedChange={() =>
                            handleOrderSelect(String(order?.id))
                          }
                          className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                        />
                      </td>

                      <td className="px-4 py-3 text-sm font-semibold text-blue-600">
                        {order?.code}
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-slate-900">
                          {order?.full_name}
                        </div>
                        {order?.phone_number && (
                          <div className="text-xs text-slate-500">
                            {order?.phone_number}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-sm text-slate-900">
                          {getDateTime(order?.created_date, "date")}
                        </div>
                        <div className="text-xs text-slate-500">
                          {getDateTime(order?.created_date, "time")}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-sm text-slate-900">
                          {getDateTime(order?.updated_date, "date")}
                        </div>
                        <div className="text-xs text-slate-500">
                          {getDateTime(order?.updated_date, "time")}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-sm text-slate-700">
                        {order?.created_by_name || order?.created_by || "System"}
                      </td>

                      <td className="px-4 py-3 text-sm font-semibold text-slate-900 text-right tabular-nums">
                        {formatCurrency(order?.grand_total)}
                      </td>

                      <td className="px-4 py-3 text-sm font-semibold text-emerald-600 text-right tabular-nums">
                        {formatCurrency(Math.max(0, order?.paid_total || 0))}
                      </td>

                      <td className="px-4 py-3 text-sm font-semibold text-rose-600 text-right tabular-nums">
                        {formatCurrency(Math.max(0, order?.debt_remaining || 0))}
                      </td>

                      <td className="px-4 py-3">
                        {getStatusBadge(order?.status)}
                      </td>

                      <td
                        className="px-4 py-3 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Loading states */}
              {isLoading && (
                <div className="p-8 text-center">
                  <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-emerald-600 border-r-transparent"></div>
                  <p className="mt-2 text-sm text-slate-500">
                    Đang tải dữ liệu...
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Sentinel */}
          <div ref={loadMoreRef} className="h-10" />
          {isFetchingNextPage && (
            <div className="py-4 text-center">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-3 border-solid border-emerald-600 border-r-transparent"></div>
            </div>
          )}
          {!hasNextPage && !isLoading && flattenOrders.length > 0 && (
            <div className="py-4 text-center text-slate-400 text-sm">
              Đã hiển thị tất cả {flattenOrders.length} đơn hàng
            </div>
          )}
        </div>
      </div>

      {/* Filter Sidebar */}
      {isFilterOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
            onClick={() => setIsFilterOpen(false)}
          />
          <div className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl z-50 flex flex-col">
            <div className="shrink-0 bg-white border-b border-slate-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">Bộ lọc</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsFilterOpen(false)}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-1 gap-4">
                <div className="grid grid-cols-1 gap-3">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">
                      Mã đơn (LIKE)
                    </label>
                    <Input
                      value={filterForm.order_code}
                      onChange={(e) =>
                        setFilterForm((prev) => ({
                          ...prev,
                          order_code: e.target.value,
                        }))
                      }
                      placeholder="VD: ORD-2025-001"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">
                      SĐT khách (LIKE)
                    </label>
                    <Input
                      value={filterForm.customer_phone}
                      onChange={(e) =>
                        setFilterForm((prev) => ({
                          ...prev,
                          customer_phone: e.target.value,
                        }))
                      }
                      placeholder="0987..."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">
                      Khách hàng ID
                    </label>
                    <Input
                      value={filterForm.customer_id}
                      onChange={(e) =>
                        setFilterForm((prev) => ({
                          ...prev,
                          customer_id: e.target.value,
                        }))
                      }
                      placeholder="Nhập ID"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">
                      Trạng thái thanh toán
                    </label>
                    <Select
                      value={filterForm.payment_status}
                      onValueChange={(v) =>
                        setFilterForm((prev) => ({
                          ...prev,
                          payment_status: v,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Tất cả" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả</SelectItem>
                        <SelectItem value={String(PaymentStatus.Completed)}>
                          Đã thanh toán
                        </SelectItem>
                        <SelectItem value={String(PaymentStatus.Unpaid)}>
                          Chưa thanh toán
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">
                      Trạng thái nợ
                    </label>
                    <Select
                      value={filterForm.debt_status}
                      onValueChange={(v) =>
                        setFilterForm((prev) => ({
                          ...prev,
                          debt_status: v,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Tất cả" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả</SelectItem>
                        <SelectItem value={String(DebtStatus.Yes)}>
                          Có nợ
                        </SelectItem>
                        <SelectItem value={String(DebtStatus.No)}>
                          Không nợ
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">
                      Phương thức thanh toán
                    </label>
                    <Select
                      value={filterForm.method}
                      onValueChange={(v) =>
                        setFilterForm((prev) => ({
                          ...prev,
                          method: v,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Tất cả" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả</SelectItem>
                        <SelectItem value={String(PaymentMethod.BankTransfer)}>
                          Chuyển khoản
                        </SelectItem>
                        <SelectItem value={String(PaymentMethod.Cash)}>
                          Tiền mặt
                        </SelectItem>
                        <SelectItem value={String(PaymentMethod.CreditCard)}>
                          Thẻ
                        </SelectItem>
                        <SelectItem value={String(PaymentMethod.DigitalWallet)}>
                          Ví điện tử
                        </SelectItem>
                        <SelectItem value={String(PaymentMethod.Multiple)}>
                          Nhiều phương thức
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">
                      Chi nhánh
                    </label>
                    <Select
                      value={filterForm.branch_id}
                      onValueChange={(v) =>
                        setFilterForm((prev) => ({
                          ...prev,
                          branch_id: v,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Theo chi nhánh hiện tại" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="current">Theo chi nhánh hiện tại</SelectItem>
                        {branchOptions.map((branch) => (
                          <SelectItem key={branch.id} value={String(branch.id)}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>

            <div className="shrink-0 bg-slate-50 border-t border-slate-200 px-6 py-4">
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={resetFilters}
                >
                  Xóa bộ lọc
                </Button>
                <Button
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                  onClick={applyFilters}
                >
                  Áp dụng
                </Button>
              </div>
            </div>
          </div>
        </>
      )}

      {selectedOrder && (
        <OrderDetailPanel
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}

/* ===== Small helper: Stat card ===== */
function StatCard({
  title,
  value,
  sub,
  icon,
  tone = "slate",
}: {
  title: string;
  value: string | number;
  sub?: string;
  icon?: React.ReactNode;
  tone?: "slate" | "emerald" | "amber" | "red" | "blue" | "rose";
}) {
  const toneMap: Record<string, string> = {
    slate: "bg-slate-50 border-slate-200 hover:border-slate-300",
    emerald: "bg-emerald-50 border-emerald-200 hover:border-emerald-300",
    amber: "bg-amber-50 border-amber-200 hover:border-amber-300",
    red: "bg-red-50 border-red-200 hover:border-red-300",
    blue: "bg-blue-50 border-blue-200 hover:border-blue-300",
    rose: "bg-rose-50 border-rose-200 hover:border-rose-300",
  };
  return (
    <div className={`rounded-md border p-2.5 transition-colors ${toneMap[tone]}`}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500">{title}</span>
        {icon}
      </div>
      <div className="text-base font-semibold leading-none text-slate-900 md:text-lg">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-slate-600">{sub}</div>}
    </div>
  );
}
