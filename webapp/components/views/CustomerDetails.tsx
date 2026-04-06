"use client";

import type { Customer, CustomerUpdateBody } from "@/lib/api/customers";
import { useCustomer, useCustomerUpdate } from "@/queries/useCustomers";
import { format } from "date-fns";
import {
  AlertCircle,
  Briefcase,
  Check,
  CreditCard,
  Edit,
  MapPin,
  Phone,
  ShoppingCart,
  Star,
  Trash2,
  Users,
  X,
  Package,
  UserCircle,
  Clock,
  type LucideIcon,
} from "lucide-react";
import React from "react";
import { getCustomerRankText } from "../customer-dashboard";
import { CustomerForm } from "../customer-form";
import { Button } from "../ui/button";
import { queryClient } from "@/queries";
import { ImagesTab } from "./images-tab";
import { useGetOrderListPage, useOrderCompleted, usePaymentHistory } from "@/queries/order";
import {
  DebtStatus,
  OrderStatus,
  OrderStatusLabel,
  PaymentMethod,
  PaymentStatus,
} from "@/lib/types/enum";
import { useCreateOrder } from "@/queries/order";
import { useBranch } from "@/contexts/branch-context";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "../ui/sheet";
import DebtOrdersSheet from "../customer/debt-orders-sheet";

type DetailField = {
  label: string;
  value: string;
  fullWidth?: boolean;
};

type DetailGroup = {
  title: string;
  icon: LucideIcon;
  fields: DetailField[];
  columns?: 1 | 2;
};

const CompactDetailGroup = ({
  title,
  icon: Icon,
  fields,
  columns = 2,
}: DetailGroup) => {
  const gridClassName =
    columns === 1
      ? "space-y-1.5"
      : "grid gap-x-5 gap-y-1.5 lg:grid-cols-2";

  return (
    <section className="px-3 py-2.5">
      <div className="mb-1.5 flex items-center gap-1.5 text-slate-800">
        <Icon className="h-3.5 w-3.5 text-blue-600" />
        <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-600">
          {title}
        </h4>
      </div>
      <div className={gridClassName}>
        {fields.map((field, index) => (
          <div
            key={`${field.label}-${index}`}
            className={`grid grid-cols-[88px_minmax(0,1fr)] items-start gap-2 text-[12px] leading-5 ${field.fullWidth ? "lg:col-span-2" : ""}`}
          >
            <span className="text-slate-500">{field.label}</span>
            <span className="break-words font-medium text-slate-900">
              {field.value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};

const InlineMetaField = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => (
  <div className="grid grid-cols-[72px_minmax(0,1fr)] items-start gap-2 text-[11px] leading-4">
    <span className="text-slate-500">{label}</span>
    <span className="font-medium text-slate-800">{value}</span>
  </div>
);

export const CustomerDetails = ({
  currentCustomer,
  isEditMode,
  handleEditCustomer,
  handleCancelInlineEdit,
  handleSaveInlineEdit,
  setShowDeleteModal,
  setShowImageUploadModal,
  onAddGroupClick,
  showToast,
}: {
  currentCustomer: Customer | null;
  isEditMode: boolean;
  handleEditCustomer: (customer: Customer) => void;
  handleCancelInlineEdit: () => void;
  handleSaveInlineEdit: (e: React.FormEvent) => void;
  setShowDeleteModal: (show: boolean) => void;
  setShowImageUploadModal: (show: boolean) => void;
  onAddGroupClick: () => void;
  showToast: (message: string) => void;
}) => {
  const [activeTab, setActiveTab] = React.useState("personal");
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [isEditSheetOpen, setIsEditSheetOpen] = React.useState(false);
  const [isDebtSheetOpen, setIsDebtSheetOpen] = React.useState(false);
  const router = useRouter();
  const { selectedBranchId } = useBranch();
  const { mutate: createOrder, isPending: isCreatingOrder } = useCreateOrder();

  const {
    data: customerDetails,
    isLoading: isLoadingCustomerDetails,
    error: customerDetailsError,
  } = useCustomer(Number(currentCustomer?.id));

  const { data: purchaseHistoryData, isLoading: isLoadingPurchases } =
    useOrderCompleted({
      customer_id: customerDetails?.id || 0,
      page_index: 1,
      page_size: 10,
      statuses: [OrderStatus.Completed, OrderStatus.Pending],
    });

  const { data: debtOrdersData, isLoading: isLoadingDebtOrders } =
    useGetOrderListPage({
      customer_id: customerDetails?.id || 0,
      page_index: 1,
      page_size: 10,
      debt_status: DebtStatus.Yes,
    });

  const { data: paymentHistoryData, isLoading: isLoadingPayments } =
    usePaymentHistory({
      customer_id: customerDetails?.id || 0,
      page_index: 1,
      page_size: 10,
    });

  const [customerFormData, setCustomerFormData] = React.useState<
    Partial<CustomerUpdateBody>
  >({
    full_name: customerDetails?.full_name,
    phone_number: customerDetails?.phone_number,
    email: customerDetails?.email,
    gender: customerDetails?.gender,
    birth_date: customerDetails?.birth_date || "",
    address_line: customerDetails?.address_line,
    company_name: customerDetails?.company_name || "",
    job_title: customerDetails?.job_title || "",
    branch_ids: customerDetails?.branches?.map((branch) => branch.id),
    group_ids: customerDetails?.groups?.map((group) => group.id),
    rank: customerDetails?.rank,
  });

  const { mutate: updateCustomer, isPending: isUpdatingCustomer } =
    useCustomerUpdate(Number(currentCustomer?.id));

  const handleSaveInfo = () => {
    updateCustomer(customerFormData, {
      onSuccess: () => {
        setIsEditSheetOpen(false);
        showToast("Cập nhật thông tin khách hàng thành công!");
        queryClient.invalidateQueries({
          queryKey: ["customer", Number(currentCustomer?.id)],
        });
      },
      onError: () => {
        showToast("Lỗi khi cập nhật thông tin khách hàng!");
      },
    });
  };

  const outstandingBalance = purchaseHistoryData?.total_debt || 0;
  const orderList = purchaseHistoryData?.items ?? [];
  const debtOrders = debtOrdersData?.items ?? [];
  const paymentItems = paymentHistoryData?.items ?? [];
  const detailGroups: DetailGroup[] = [
    {
      title: "Liên hệ",
      icon: Phone,
      fields: [
        {
          label: "SĐT",
          value: customerDetails?.phone_number || "—",
        },
        {
          label: "Email",
          value: customerDetails?.email || "—",
        },
        {
          label: "Zalo",
          value: customerDetails?.zalo_number || "—",
        },
        {
          label: "Facebook",
          value: customerDetails?.facebook || "—",
        },
      ],
    },
    {
      title: "Thông tin cá nhân",
      icon: UserCircle,
      fields: [
        {
          label: "Giới tính",
          value:
            customerDetails?.gender === 0
              ? "Nam"
              : customerDetails?.gender === 1
                ? "Nữ"
                : "Khác",
        },
        {
          label: "Ngày sinh",
          value: customerDetails?.birth_date
            ? format(new Date(customerDetails.birth_date), "dd/MM/yyyy")
            : "—",
        },
        {
          label: "Chiều cao",
          value: customerDetails?.height
            ? `${customerDetails.height} cm`
            : "—",
        },
        {
          label: "Cân nặng",
          value: customerDetails?.weight
            ? `${customerDetails.weight} kg`
            : "—",
        },
      ],
    },
    {
      title: "Địa chỉ",
      icon: MapPin,
      fields: [
        {
          label: "Địa chỉ",
          value: customerDetails?.address_line || "—",
          fullWidth: true,
        },
        {
          label: "Phường/Xã",
          value: customerDetails?.ward || "—",
        },
        {
          label: "Quận/Huyện",
          value: customerDetails?.district || "—",
        },
        {
          label: "Tỉnh/TP",
          value: customerDetails?.city || "—",
        },
        {
          label: "Quốc gia",
          value: customerDetails?.nation || "—",
        },
      ],
    },
    {
      title: "Công việc",
      icon: Briefcase,
      fields: [
        {
          label: "Nghề nghiệp",
          value: customerDetails?.job_title || "—",
        },
        {
          label: "Công ty",
          value: customerDetails?.company_name || "—",
        },
        {
          label: "MST",
          value: customerDetails?.tax_number || "—",
        },
      ],
    },
    {
      title: "Thẻ thành viên & thời gian",
      icon: Clock,
      fields: [
        {
          label: "Mã thẻ",
          value: customerDetails?.card_code || "Không có",
        },
        {
          label: "Tạo lúc",
          value: customerDetails?.created_date
            ? format(new Date(customerDetails.created_date), "dd/MM/yyyy HH:mm")
            : "—",
        },
        {
          label: "Người tạo",
          value: customerDetails?.created_by || "—",
        },
        {
          label: "Cập nhật",
          value: customerDetails?.updated_date
            ? format(new Date(customerDetails.updated_date), "dd/MM/yyyy HH:mm")
            : "—",
        },
        {
          label: "Người cập nhật",
          value: customerDetails?.updated_by || "—",
        },
      ],
    },
  ];

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      {customerDetails ? (
        <>
          <div className="border-b border-slate-200 bg-white px-3 py-2 flex-shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Chi tiết khách hàng
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 border-red-300 bg-white px-2.5 text-[10px] font-medium text-red-600 hover:bg-red-50"
                  onClick={() => setShowDeleteModal(true)}
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Xóa
                </Button>
                <Button
                  size="sm"
                  className="h-7 bg-blue-600 px-2.5 text-[10px] font-semibold text-white hover:bg-blue-700"
                  onClick={() => setIsEditSheetOpen(true)}
                >
                  <Edit className="w-3 h-3 mr-1" />
                  Chỉnh sửa
                </Button>
              </div>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="space-y-2 p-2.5">
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="relative flex-shrink-0">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white shadow-sm">
                          {currentCustomer?.initials}
                        </div>
                        <div className="absolute -bottom-1 -right-1 bg-amber-400 rounded-full p-1 shadow-sm">
                          <Star className="w-2.5 h-2.5 text-white fill-white" />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-[16px] font-semibold text-slate-900">
                            {customerDetails?.full_name}
                          </h3>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${customerDetails?.rank === 4
                              ? "bg-slate-100 text-slate-700"
                              : customerDetails?.rank === 3
                                ? "bg-blue-100 text-blue-700"
                                : customerDetails?.rank === 2
                                  ? "bg-amber-100 text-amber-700"
                                  : customerDetails?.rank === 1
                                    ? "bg-slate-100 text-slate-600"
                                    : "bg-gray-100 text-gray-600"
                              }`}
                          >
                            {getCustomerRankText(customerDetails?.rank)}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                            {customerDetails?.code}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {customerDetails?.phone_number || "—"}
                          </span>
                          {customerDetails?.email && (
                            <span className="truncate">{customerDetails.email}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 shrink-0 border-slate-300 bg-transparent px-2.5 text-[10px] text-slate-700 hover:bg-slate-50"
                      onClick={onAddGroupClick}
                    >
                      <Users className="w-3 h-3 mr-1" />
                      Thêm nhóm
                    </Button>
                  </div>

                  {outstandingBalance > 0 && (
                    <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2">
                      <button
                        type="button"
                        onClick={() => setIsDebtSheetOpen(true)}
                        className="flex items-center text-red-700 text-[12px] w-full text-left hover:text-red-800"
                      >
                        <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                        <div>
                          <span className="font-semibold">Công nợ: </span>
                          <span className="font-bold underline decoration-dotted">
                            {outstandingBalance.toLocaleString("vi-VN")}đ
                          </span>
                          <span className="text-[11px] ml-2">
                            {isLoadingPurchases ? "Đang tải..." : "Xem đơn còn nợ"}
                          </span>
                        </div>
                      </button>
                    </div>
                  )}

                  <div className="mt-2 grid gap-x-4 gap-y-1.5 border-t border-slate-200 pt-2 md:grid-cols-2 xl:grid-cols-4">
                    <InlineMetaField
                      label="Loại"
                      value={
                        customerDetails?.client_source === 0
                          ? "NV giới thiệu"
                          : customerDetails?.client_source === 1
                            ? "KH giới thiệu"
                            : "FB Ads"
                      }
                    />
                    <InlineMetaField
                      label="Người GT"
                      value={customerDetails?.referral_name || "Không có"}
                    />
                    <InlineMetaField
                      label="Chi nhánh"
                      value={
                        customerDetails?.branches
                          ?.map((b) => b.branch_name)
                          .join(", ") || "Không có"
                      }
                    />
                    <InlineMetaField
                      label="Nhóm"
                      value={
                        customerDetails?.groups?.map((g) => g.name).join(", ") ||
                        "Không có"
                      }
                    />
                  </div>
                </div>

                <div className="border-b border-slate-200">
                  <nav className="flex gap-1">
                    {[
                      { id: "personal", label: "Cá nhân", icon: UserCircle },
                      { id: "purchases", label: "Mua hàng", icon: ShoppingCart },
                      { id: "images", label: "Hình ảnh", icon: Package },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        className={`flex items-center gap-1.5 border-b-2 px-2.5 py-1.5 text-[12px] font-medium transition-all ${activeTab === tab.id
                          ? "border-blue-600 text-blue-600"
                          : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                          }`}
                        onClick={() => setActiveTab(tab.id)}
                      >
                        <tab.icon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    ))}
                  </nav>
                </div>

                {activeTab === "personal" && (
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    {detailGroups.map((group, index) => (
                      <div
                        key={group.title}
                        className={index > 0 ? "border-t border-slate-200" : ""}
                      >
                        <CompactDetailGroup {...group} />
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "purchases" && (
                  <div>
                    {isLoadingPurchases ? (
                      <div className="text-center py-8 text-slate-500 text-sm">
                        Đang tải...
                      </div>
                    ) : purchaseHistoryData?.items &&
                      purchaseHistoryData?.items?.length > 0 ? (
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                        <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200 bg-slate-50">
                          <div className="px-3 py-2">
                            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                              Tổng đơn
                            </p>
                            <p className="mt-0.5 text-[15px] font-semibold text-slate-900">
                              {purchaseHistoryData.total_count || 0}
                            </p>
                          </div>
                          <div className="px-3 py-2">
                            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                              Chi tiêu
                            </p>
                            <p className="mt-0.5 text-[13px] font-semibold text-emerald-700">
                              {(purchaseHistoryData.total_amount || 0).toLocaleString(
                                "vi-VN"
                              )}
                              đ
                            </p>
                          </div>
                          <div className="px-3 py-2">
                            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                              Công nợ
                            </p>
                            <p className="mt-0.5 text-[13px] font-semibold text-red-700">
                              {(purchaseHistoryData.total_debt || 0).toLocaleString(
                                "vi-VN"
                              )}
                              đ
                            </p>
                          </div>
                        </div>

                        <div className="divide-y divide-slate-200">
                          {purchaseHistoryData.items.map((order: any) => (
                            <div key={order.id} className="px-3 py-2 text-[12px]">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900">
                                    #{order.code}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    {format(
                                      new Date(order.created_date),
                                      "dd/MM/yyyy HH:mm"
                                    )}
                                  </div>
                                  <div className="mt-1 text-[11px] text-slate-500">
                                    Chi nhánh: {order.branch_name}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-semibold text-slate-900">
                                    {order.grand_total?.toLocaleString("vi-VN")}đ
                                  </div>
                                  <span
                                    className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${order.status_id === OrderStatus.Completed
                                      ? "bg-green-100 text-green-700"
                                      : "bg-gray-100 text-gray-700"
                                      }`}
                                  >
                                    {order.status_name}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {purchaseHistoryData.total_pages > 1 && (
                          <div className="border-t border-slate-200 px-3 py-2 text-center text-[11px] text-slate-500">
                            Trang {purchaseHistoryData.page_index} /{" "}
                            {purchaseHistoryData.total_pages}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-500 text-sm">
                        Chưa có lịch sử mua hàng
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "images" && (
                  <ImagesTab
                    currentCustomer={customerDetails}
                    onShowImageUploadModal={() => setShowImageUploadModal(true)}
                  />
                )}
              </div>
            </div>

            <div className="flex justify-center gap-2.5 border-t border-slate-200 bg-slate-50 px-3 py-2.5 flex-shrink-0">
              <Button
                size="sm"
                className="h-8 rounded-lg bg-blue-600 px-4 text-[12px] font-semibold text-white hover:bg-blue-700"
                disabled={!currentCustomer?.id || isCreatingOrder}
                onClick={() => {
                  if (!currentCustomer?.id) {
                    toast.error("Vui lòng chọn khách hàng.");
                    return;
                  }
                  if (!selectedBranchId) {
                    toast.error("Vui lòng chọn chi nhánh.");
                    return;
                  }
                  createOrder(
                    {
                      customer_id: Number(currentCustomer.id),
                      branch_id: selectedBranchId,
                      order_infor: {
                        subtotal: 0,
                        order_discount_total: 0,
                        coupon_code: "",
                        coupon_discount_total: 0,
                        tax_total: 0,
                        fee_total: 0,
                        grand_total: 0,
                        paid_total: 0,
                      },
                      payment_infor: {
                        method: PaymentMethod.Cash,
                        ref_code: "",
                        payment_status: PaymentStatus.Unpaid,
                        debt_status: DebtStatus.No,
                      },
                      services: [],
                    },
                    {
                      onSuccess: (data) => {
                        const orderId = data.items?.order_id;
                        router.push(
                          orderId ? `/cashier?order_id=${orderId}` : "/cashier"
                        );
                      },
                    }
                  );
                }}
              >
                <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
                {isCreatingOrder ? "Đang tạo..." : "Tạo đơn hàng"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 rounded-lg border-slate-300 bg-transparent px-4 text-[12px] font-semibold text-slate-700 hover:bg-slate-100"
                onClick={() =>
                  console.log("Manage points for:", currentCustomer?.id)
                }
              >
                <Star className="w-3.5 h-3.5 mr-1.5" />
                Quản lý điểm
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex items-center justify-center h-full text-slate-500 text-sm">
          Chọn khách hàng để xem chi tiết
        </div>
      )}

      <Sheet open={isEditSheetOpen} onOpenChange={setIsEditSheetOpen}>
        <SheetContent className="sm:max-w-xl overflow-y-auto bg-slate-50">
          <SheetHeader className="bg-blue-600 -mx-6 -mt-6 mb-6 px-6 py-4">
            <SheetTitle className="text-white text-lg font-bold flex items-center gap-2">
              <Edit className="w-5 h-5" />
              Chỉnh sửa thông tin khách hàng
            </SheetTitle>
          </SheetHeader>

          <div className="pb-20">
            {customerDetails && (
              <CustomerForm
                customerDetails={customerDetails}
                customerFormData={customerFormData}
                setCustomerFormData={setCustomerFormData}
              />
            )}
          </div>

          <SheetFooter className="bg-white border-t border-slate-200 -mx-6 -mb-6 px-6 py-4 sticky bottom-0">
            <div className="flex gap-3 w-full">
              <Button
                variant="outline"
                onClick={() => setIsEditSheetOpen(false)}
                className="flex-1 h-10 text-sm border-slate-300 hover:bg-slate-50"
                disabled={isUpdatingCustomer}
              >
                <X className="w-4 h-4 mr-2" />
                Hủy
              </Button>
              <Button
                onClick={handleSaveInfo}
                className="flex-1 h-10 text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-sm font-semibold"
                disabled={isUpdatingCustomer}
              >
                <Check className="w-4 h-4 mr-2" />
                {isUpdatingCustomer ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <DebtOrdersSheet
        open={isDebtSheetOpen}
        onOpenChange={setIsDebtSheetOpen}
        debtOrders={debtOrders}
        isLoading={isLoadingDebtOrders}
        paymentItems={paymentItems}
        paymentLoading={isLoadingPayments}
      />

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-[400px] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-red-50">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center">
                <Trash2 className="w-5 h-5 mr-2 text-red-600" />
                Cảnh báo
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteModal(false)}
                className="h-8 w-8 p-0 hover:bg-white/50 rounded-full"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-6">
              <p className="text-gray-700 mb-2">
                Bạn có chắc chắn muốn xóa khách hàng này không?
              </p>
              <p className="text-red-600 text-sm">
                (Chú ý: Không thể khôi phục thông tin sau khi xóa!)
              </p>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 rounded-lg border-gray-300 hover:bg-gray-50"
              >
                <X className="w-4 h-4 mr-2" />
                Không
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700 text-white px-6 rounded-lg shadow-sm"
              // onClick={confirmDeleteCustomer}
              >
                <Check className="w-4 h-4 mr-2" />
                Có
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
