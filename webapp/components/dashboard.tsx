"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Users,
  FileText,
  CreditCard,
  BarChart3,
  Calendar,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { RevenueTargetModal } from "@/components/revenue-target-modal";
import { useBranch } from "@/contexts/branch-context";
import {
  useGetTopBranches,
  useGetRevenueMetrics,
  useGetRevenueOverview,
  useGetRecentActivities,
  useGetTopProducts,
  useGetTopServices,
} from "@/queries/revenue-dashboard";

interface SerializedUser {
  email: string;
  name: string;
  role: string;
  rank?: number;
}

interface CustomerDashboardProps {
  user: SerializedUser;
}

export enum CustomerRank {
  Normal = 0,
  New = 1,
  Old = 2,
  VIP = 3,
  Loyal = 4,
}

const RANK_TEXT: Record<CustomerRank, string> = {
  [CustomerRank.Normal]: "Khách hàng thường",
  [CustomerRank.New]: "Khách hàng mới",
  [CustomerRank.Old]: "Khách hàng cũ",
  [CustomerRank.VIP]: "Khách hàng VIP",
  [CustomerRank.Loyal]: "Khách hàng thân thiết",
};

export function getCustomerRankText(value: number | null | undefined): string {
  if (value == null) return "Không xác định";
  return RANK_TEXT[value as CustomerRank] ?? "Không xác định";
}

export default function Dashboard({ user }: CustomerDashboardProps) {
  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false);
  const [overviewPeriod, setOverviewPeriod] = useState<
    "month" | "week" | "year"
  >("month");
  const { selectedBranchId } = useBranch();
  const { data: topBranches, isLoading: isLoadingBranches } =
    useGetTopBranches(10);
  const { data: metrics, isLoading: isLoadingMetrics } = useGetRevenueMetrics();
  const { data: overview, isLoading: isLoadingOverview } =
    useGetRevenueOverview({
      branchId: selectedBranchId ?? undefined,
      period: overviewPeriod,
    });
  const { data: recentActivities, isLoading: isLoadingActivities } =
    useGetRecentActivities(10);
  const { data: topServices, isLoading: isLoadingTopServices } =
    useGetTopServices(5);
  const { data: topProducts, isLoading: isLoadingTopProducts } =
    useGetTopProducts(5);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN").format(amount) + "VND";
  };

  const formatActivityTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900">{`Tháng ${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name === "service"
                ? "Dịch vụ"
                : entry.name === "product"
                ? "Sản phẩm"
                : "Tổng"}
              : {formatCurrency(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const currentRevenue = overview?.currentRevenue || 0;
  const totalRevenueYear = overview?.totalRevenueYear || 0;
  const targetRevenue = overview?.targetAmount || 0;
  const progressPercentage =
    overview?.completionPercent ||
    Math.min((currentRevenue / targetRevenue) * 100, 100);
  const changePercent = overview?.changePercent || 0;
  const isIncrease = overview?.isIncrease ?? true;
  const topItemColors = ["#a855f7", "#f97316", "#fbbf24", "#22c55e", "#38bdf8"];

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-slate-100/60">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="space-y-3 p-3 xl:space-y-3.5 xl:p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-[18px] font-bold text-slate-900">Tổng quan</h1>
          <div className="flex items-center space-x-1.5 text-[12px] text-slate-600">
            <Calendar className="w-4 h-4" />
            <span>Hôm nay, {new Date().toLocaleDateString("vi-VN")}</span>
          </div>
        </div>

        <Card className="bg-gradient-to-br from-purple-700 via-fuchsia-600 to-indigo-700 text-white border-0 shadow-xl overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full blur-2xl"></div>
          <CardContent className="p-4 relative z-10 xl:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="rounded-lg border border-white/30 bg-white/20 p-2.5 backdrop-blur-sm">
                      <BarChart3 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Mục tiêu doanh thu</h3>
                      <p className="text-xs text-white/90">Theo dõi tiến độ</p>
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-2">
                    {(["week", "month", "year"] as const).map((period) => (
                      <Button
                        key={period}
                        variant="ghost"
                        size="sm"
                        onClick={() => setOverviewPeriod(period)}
                        className={`h-7 px-2.5 text-[11px] rounded-full border ${
                          overviewPeriod === period
                            ? "bg-white/90 text-slate-900 border-white/70"
                            : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                        }`}
                      >
                        {period === "week"
                          ? "Tuần"
                          : period === "month"
                          ? "Tháng"
                          : "Năm"}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsTargetModalOpen(true)}
                    className="bg-white/10 hover:bg-white/20 text-white border-0 backdrop-blur-sm h-8 w-8 rounded-lg transition-all"
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="mb-1 text-xs text-white/80">Hiện tại</div>
                    <div className="text-xl font-bold">
                      {isLoadingOverview
                        ? "..."
                        : formatCurrency(currentRevenue)}
                    </div>
                    <div className="mt-1 flex items-center">
                      {isIncrease ? (
                        <TrendingUp className="w-3.5 h-3.5 mr-1 text-white" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5 mr-1 text-white" />
                      )}
                      <span className="text-white text-[12px] font-medium">
                        {isIncrease ? "+" : ""}
                        {changePercent?.toFixed(1)}% so với kỳ trước
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 text-xs text-white/80">Mục tiêu</div>
                    <div className="text-xl font-bold">
                      {isLoadingOverview
                        ? "..."
                        : formatCurrency(targetRevenue)}
                    </div>
                    <div className="mt-1 text-[12px] text-white/80">
                      Còn lại:{" "}
                      {isLoadingOverview
                        ? "..."
                        : formatCurrency(targetRevenue - totalRevenueYear)}
                    </div>
                    <div className="mt-1 text-[12px] text-white/80">
                      Doanh thu YTD:{" "}
                      {isLoadingOverview
                        ? "..."
                        : formatCurrency(totalRevenueYear)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="ml-4 flex flex-col items-center">
                <div className="relative h-20 w-20 xl:h-24 xl:w-24">
                  <svg
                    className="h-20 w-20 transform -rotate-90 xl:h-24 xl:w-24"
                    viewBox="0 0 100 100"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="8"
                      fill="none"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="white"
                      strokeWidth="8"
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 40}`}
                      strokeDashoffset={`${
                        2 * Math.PI * 40 * (1 - progressPercentage / 100)
                      }`}
                      className="transition-all duration-1000 ease-out drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-base font-bold xl:text-lg">
                        {typeof progressPercentage === "number"
                          ? progressPercentage.toFixed(1)
                          : "0.0"}
                        %
                      </div>
                      {/* <div className="text-xs text-white/80">Hoàn thành</div> */}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-white/20 pt-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-white/80">
                  {overview?.daysRemaining !== null &&
                  overview?.daysRemaining !== undefined
                    ? `Còn ${overview.daysRemaining} ngày`
                    : "Dự kiến hoàn thành:"}
                </span>
                <span className="font-medium">
                  {isLoadingOverview
                    ? "..."
                    : overview?.deadline
                    ? new Date(overview.deadline).toLocaleDateString("vi-VN")
                    : "Tháng 12, 2024"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
          {/* Mint/Teal - Revenue */}
          <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-0 shadow-lg hover:shadow-xl transition-all">
            <CardContent className="p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="rounded-lg bg-white/20 p-1.5 backdrop-blur-sm">
                  <BarChart3 className="w-3.5 h-3.5 text-white" />
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="mb-0.5 text-base font-bold">
                {isLoadingMetrics
                  ? "..."
                  : formatCurrency(metrics?.totalRevenue || 0)}
              </div>
              <div className="mb-1.5 text-[11px] text-white/90">Tổng doanh thu</div>
              <div className="flex items-center text-[11px]">
                {metrics?.totalRevenueIsIncrease ? (
                  <TrendingUp className="w-3 h-3 mr-1 text-white" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-1 text-white" />
                )}
                <span className="font-medium">
                  {metrics?.totalRevenueChangePercent !== null
                    ? `${
                        metrics?.totalRevenueIsIncrease ? "+" : ""
                      }${metrics?.totalRevenueChangePercent?.toFixed(1)}%`
                    : "0"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Orange - Customers */}
          <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-0 shadow-lg hover:shadow-xl transition-all">
            <CardContent className="p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="rounded-lg bg-white/20 p-1.5 backdrop-blur-sm">
                  <Users className="w-3.5 h-3.5 text-white" />
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="mb-0.5 text-base font-bold">
                {isLoadingMetrics
                  ? "..."
                  : new Intl.NumberFormat("vi-VN").format(
                      metrics?.totalCustomers || 0
                    )}
              </div>
              <div className="mb-1.5 text-[11px] text-white/90">Tổng khách hàng</div>
              <div className="flex items-center text-[11px]">
                {metrics?.totalCustomersIsIncrease ? (
                  <TrendingUp className="w-3 h-3 mr-1 text-white" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-1 text-white" />
                )}
                <span className="font-medium">
                  {metrics?.totalCustomersChangePercent !== null
                    ? `${
                        metrics?.totalCustomersIsIncrease ? "+" : ""
                      }${metrics?.totalCustomersChangePercent?.toFixed(1)}%`
                    : "0"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Yellow - Invoices */}
          <Card className="bg-gradient-to-br from-yellow-400 to-amber-500 text-white border-0 shadow-lg hover:shadow-xl transition-all">
            <CardContent className="p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="rounded-lg bg-white/20 p-1.5 backdrop-blur-sm">
                  <FileText className="w-3.5 h-3.5 text-white" />
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="mb-0.5 text-base font-bold">
                {isLoadingMetrics
                  ? "..."
                  : new Intl.NumberFormat("vi-VN").format(
                      metrics?.totalOrders || 0
                    )}
              </div>
              <div className="mb-1.5 text-[11px] text-white/90">Tổng hóa đơn</div>
              <div className="flex items-center text-[11px]">
                {metrics?.totalOrdersIsIncrease ? (
                  <TrendingUp className="w-3 h-3 mr-1 text-white" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-1 text-white" />
                )}
                <span className="font-medium">
                  {metrics?.totalOrdersChangePercent !== null
                    ? `${
                        metrics?.totalOrdersIsIncrease ? "+" : ""
                      }${metrics?.totalOrdersChangePercent?.toFixed(1)}%`
                    : "0"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Red - Cards */}
          <Card className="bg-gradient-to-br from-red-500 to-rose-600 text-white border-0 shadow-lg hover:shadow-xl transition-all">
            <CardContent className="p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="rounded-lg bg-white/20 p-1.5 backdrop-blur-sm">
                  <CreditCard className="w-3.5 h-3.5 text-white" />
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="mb-0.5 text-base font-bold">
                {isLoadingMetrics
                  ? "..."
                  : new Intl.NumberFormat("vi-VN").format(
                      metrics?.totalVouchers || 0
                    )}
              </div>
              <div className="mb-1.5 text-[11px] text-white/90">Tổng số thẻ</div>
              <div className="flex items-center text-[11px]">
                {metrics?.totalVouchersIsIncrease ? (
                  <TrendingUp className="w-3 h-3 mr-1 text-white" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-1 text-white" />
                )}
                <span className="font-medium">
                  {metrics?.totalVouchersChangePercent !== null
                    ? `${
                        metrics?.totalVouchersIsIncrease ? "+" : ""
                      }${metrics?.totalVouchersChangePercent?.toFixed(1)}%`
                    : "0"}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.7fr)_300px]">
          <Card className="bg-white border border-blue-200 shadow-sm">
            <CardHeader className="pb-2.5">
              <CardTitle className="text-[15px] font-bold text-slate-900">
                Hoạt động gần đây
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {isLoadingActivities ? (
                <div className="text-sm text-slate-500">Đang tải...</div>
              ) : recentActivities && recentActivities.length > 0 ? (
                recentActivities.slice(0, 6).map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-start space-x-2.5 rounded-lg p-1.5 hover:bg-blue-50 transition-colors"
                  >
                    <div className="mt-0.5 w-11 text-[11px] font-medium text-slate-500">
                      {formatActivityTime(activity.createdDate)}
                    </div>
                    <div className="flex-1">
                      <p className="text-[12px] text-slate-700">{activity.title}</p>
                    </div>
                    <div
                      className="mt-1 h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: activity.iconColor || "#64748b",
                      }}
                    ></div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-500">
                  Không có hoạt động nào
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-3">
            <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-3">
                <h3 className="mb-2.5 text-[15px] font-bold">
                  Chi nhánh doanh nghiệp
                </h3>
                <div className="space-y-2">
                  {isLoadingBranches ? (
                    <div className="text-[11px] text-white/90">Đang tải...</div>
                  ) : topBranches && topBranches.length > 0 ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-white/90">
                          Chi nhánh hoạt động
                        </span>
                        <span className="text-[13px] font-bold">
                          {topBranches.length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[11px] text-white/90">
                          Doanh thu trung bình
                        </span>
                        <span className="text-[13px] font-bold text-right">
                          {formatCurrency(
                            Math.round(
                              topBranches.reduce((sum, b) => sum + b.revenue, 0) /
                                topBranches.length
                            )
                          )}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] text-white/90">Không có dữ liệu</div>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-7 w-full bg-white/20 text-[11px] text-white border-0 backdrop-blur-sm hover:bg-white/30"
                  >
                    Xem thêm
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-600 to-blue-700 text-white border-0 shadow-lg">
              <CardContent className="p-3">
                <h3 className="mb-2.5 text-[15px] font-bold">Thao tác nhanh</h3>
                <div className="space-y-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-7 w-full bg-white text-[11px] font-medium text-blue-700 border-0 shadow-sm hover:bg-white/90"
                  >
                    Tạo hóa đơn mới
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-7 w-full bg-white/10 text-[11px] text-white border border-white/20 backdrop-blur-sm hover:bg-white/20"
                  >
                    Thêm khách hàng
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-7 w-full bg-white/10 text-[11px] text-white border border-white/20 backdrop-blur-sm hover:bg-white/20"
                  >
                    Xem báo cáo
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {/* Purple - Top Services Card */}
          <Card className="bg-white border border-purple-200 shadow-sm">
            <CardHeader className="pb-2.5">
              <CardTitle className="text-[15px] font-bold text-slate-900">
                Top Dịch vụ
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {isLoadingTopServices ? (
                <div className="text-sm text-slate-500">Đang tải...</div>
              ) : topServices && topServices.length > 0 ? (
                topServices.map((item, index) => (
                  <div
                    key={item.serviceId}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex flex-1 items-center space-x-2.5">
                      <span className="w-5 text-[11px] font-bold text-slate-500">
                        {String(item.rank).padStart(2, "0")}
                      </span>
                      <span className="flex-1 text-[13px] text-slate-700">
                        {item.serviceName}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <Progress
                        value={item.percentage}
                        className="h-1.5 w-14"
                      />
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                        style={{
                          backgroundColor:
                            topItemColors[index % topItemColors.length],
                        }}
                      >
                        {item.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-500">Không có dữ liệu</div>
              )}
            </CardContent>
          </Card>

          {/* Indigo - Top Products Card */}
          <Card className="bg-white border border-indigo-200 shadow-sm">
            <CardHeader className="pb-2.5">
              <CardTitle className="text-[15px] font-bold text-slate-900">
                Top Sản phẩm
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {isLoadingTopProducts ? (
                <div className="text-sm text-slate-500">Đang tải...</div>
              ) : topProducts && topProducts.length > 0 ? (
                topProducts.map((item, index) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex flex-1 items-center space-x-2.5">
                      <span className="w-5 text-[11px] font-bold text-slate-500">
                        {String(item.rank).padStart(2, "0")}
                      </span>
                      <span className="flex-1 text-[13px] text-slate-700">
                        {item.productName}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <Progress
                        value={item.percentage}
                        className="h-1.5 w-14"
                      />
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                        style={{
                          backgroundColor:
                            topItemColors[index % topItemColors.length],
                        }}
                      >
                        {item.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-500">Không có dữ liệu</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      </div>

      <RevenueTargetModal
        open={isTargetModalOpen}
        onOpenChange={setIsTargetModalOpen}
      />
    </div>
  );
}
