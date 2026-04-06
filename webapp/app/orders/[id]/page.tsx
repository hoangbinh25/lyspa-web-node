"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  OrderItemEditModal,
  type OrderItemEditValues,
} from "@/components/cashier/order-item-edit-modal";
import { OrderListing } from "@/components/cashier/order-listing";
import { ProductList } from "@/components/cashier/product-list";
import { ServiceList } from "@/components/cashier/service-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useBranch } from "@/contexts/branch-context";
import type { IProductListItem } from "@/lib/api/product";
import type { IServiceListItem } from "@/lib/api/service";
import {
  DebtStatus,
  OrderItemType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/lib/types/enum";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { getDateTime } from "@/lib/utils/time";
import {
  useGetOrderDetail,
  useUpdateOrder,
  useAddOrderItem,
  useUpdateOrderItem,
  useDeleteOrderItem,
} from "@/queries/order";
import { useCustomer } from "@/queries/useCustomers";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Menu,
  Package,
  Phone,
  Save,
  Search,
  ShoppingCart,
  User,
  X,
  Clock,
  CheckCircle,
  DollarSign,
  AlertTriangle,
  Loader2,
  Receipt,
  Building2,
  Hash,
  Calendar,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useOrderForm, OrderFormProvider } from "@/contexts/order-form-context";
import {
  type OrderItem,
  transformOrderDataToApiFormat,
} from "@/contexts/reducer";
import { Suspense } from "react";
import Loading from "./edit/loading";

type PendingAddItem =
  | { kind: "service"; item: IServiceListItem }
  | { kind: "product"; item: IProductListItem };

const createClientRequestId = () =>
  `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

function OrderEditContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useParams();
  const orderId = Number(params.id);
  const { selectedBranchId } = useBranch();

  const [activeTab, setActiveTab] = useState<"services" | "products">("services");
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [editItem, setEditItem] = useState<OrderItem | null>(null);
  const [pendingAddItem, setPendingAddItem] = useState<PendingAddItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const { data: orderData, isLoading: isLoadingOrder } = useGetOrderDetail(orderId);
  const orderDetails = orderData?.items;

  const customerId = orderDetails?.customer_id;
  const { data: customer } = useCustomer(customerId);

  const { mutateAsync: updateOrder } = useUpdateOrder();
  const { mutateAsync: addOrderItem } = useAddOrderItem();
  const { mutateAsync: updateOrderItem } = useUpdateOrderItem();
  const { mutateAsync: deleteOrderItem } = useDeleteOrderItem();

  const {
    state,
    orderPatch,
    itemAdd,
    itemUpdateById,
    itemRemoveById,
    itemsSet,
    hydrate,
  } = useOrderForm();

  // Hydrate state from order details
  useEffect(() => {
    if (!orderDetails) return;

    const services = orderDetails.services || (orderDetails as any)?.items || [];
    const items: OrderItem[] = services.map((item: any) => ({
      id: item.ref_id || item.id,
      orderDetailId: item.id,
      name: item.name_snapshot || item.name,
      price: item.unit_price,
      quantity: item.qty,
      type: item.type ?? OrderItemType.ServiceSession,
      discountAmount: item.discount_amount ?? undefined,
      discountPercent: item.discount_percent ?? undefined,
      code: item.code,
      serviceEmployeeId: item.service_employee_id,
      serviceEmployeeIds: item.service_employee_ids,
      serviceEmployeeName: item.service_employee_name,
      serviceEmployeeNames: item.service_employee_names,
      consultantId: item.consultant_employee_id,
      consultantName: item.consultant_name,
      salesId: item.sales_employee_id,
      salesName: item.sales_name,
      referralId: item.referrer_employee_id,
      referralName: item.referrer_name,
    }));

    hydrate({
      branch_id: orderDetails.branch_id,
      customer: {
        id: orderDetails.customer_id,
        name: orderDetails.full_name || customer?.full_name || "",
        phone_number: orderDetails.phone_number || customer?.phone_number || "",
        address: "",
        tier: "",
        points: 0,
        code: "",
        debt: 0,
      },
      order: {
        id: orderDetails.id,
        code: orderDetails.code,
        row_version: orderDetails.row_version || orderDetails.rowVersion,
        subtotal: orderDetails.subtotal,
        line_discount_total: orderDetails.line_discount_total,
        order_discount_total: orderDetails.order_discount_total,
        coupon_code: orderDetails.coupon_code || undefined,
        coupon_discount_total: orderDetails.coupon_discount_total ?? 0,
        tax_total: orderDetails.tax_total,
        fee_total: orderDetails.fee_total,
        grand_total: orderDetails.grand_total,
        paid_total: orderDetails.paid_total,
        note: orderDetails.note,
      },
      items,
      voucher: [],
      voucher_infor: { money: [], times: [], combo: [] },
      payments: {
        method: PaymentMethod.Cash,
        ref_code: "",
        payment_status: PaymentStatus.Unpaid,
        debt_status: DebtStatus.No,
      },
    });
  }, [orderDetails, customer, hydrate]);

  const pendingExistingItem = useMemo(() => {
    if (!pendingAddItem) return null;
    if (pendingAddItem.kind === "service") {
      return (
        state.items.find(
          (item) =>
            item.id === pendingAddItem.item.id &&
            item.type === OrderItemType.ServiceSession
        ) || null
      );
    }
    if (pendingAddItem.kind === "product") {
      return (
        state.items.find(
          (item) =>
            item.id === pendingAddItem.item.id &&
            item.type === OrderItemType.Product
        ) || null
      );
    }
    return null;
  }, [pendingAddItem, state.items]);

  const pendingModalItem = useMemo<OrderItem | null>(() => {
    if (!pendingAddItem) return null;
    if (pendingExistingItem) {
      return {
        ...pendingExistingItem,
        quantity: pendingExistingItem.quantity + 1,
      };
    }
    if (pendingAddItem.kind === "service") {
      return {
        id: pendingAddItem.item.id,
        name: pendingAddItem.item.name,
        price: Number(pendingAddItem.item.sell_price),
        quantity: 1,
        type: OrderItemType.ServiceSession,
        code: pendingAddItem.item.code,
      };
    }
    if (pendingAddItem.kind === "product") {
      return {
        id: pendingAddItem.item.id,
        name: pendingAddItem.item.product_name,
        price: Number(pendingAddItem.item.sell_price),
        quantity: 1,
        type: OrderItemType.Product,
        code: pendingAddItem.item.product_code,
      };
    }
    return null;
  }, [pendingAddItem, pendingExistingItem]);

  const handleAddService = (service: IServiceListItem) => {
    setPendingAddItem({ kind: "service", item: service });
  };

  const handleAddProduct = (product: IProductListItem) => {
    setPendingAddItem({ kind: "product", item: product });
  };

  const handleConfirmAddItem = async (values: OrderItemEditValues) => {
    if (!pendingAddItem) return;

    const newItem: OrderItem = {
      id: pendingAddItem.kind === "service" ? pendingAddItem.item.id : pendingAddItem.item.id,
      name: pendingAddItem.kind === "service" ? pendingAddItem.item.name : pendingAddItem.item.product_name,
      price: pendingAddItem.kind === "service" ? Number(pendingAddItem.item.sell_price) : Number(pendingAddItem.item.sell_price),
      quantity: values.quantity,
      type: pendingAddItem.kind === "service" ? OrderItemType.ServiceSession : OrderItemType.Product,
      code: pendingAddItem.kind === "service" ? pendingAddItem.item.code : pendingAddItem.item.product_code,
      discountAmount: values.discountAmount,
      discountPercent: values.discountPercent,
      serviceEmployeeIds: values.serviceEmployeeIds,
      consultantId: values.consultantId,
      salesId: values.salesId,
      referralId: values.referralId,
    };

    if (pendingExistingItem) {
      itemUpdateById(pendingExistingItem.id, {
        quantity: values.quantity,
        discountAmount: values.discountAmount,
        discountPercent: values.discountPercent,
        serviceEmployeeIds: values.serviceEmployeeIds,
        consultantId: values.consultantId,
        salesId: values.salesId,
        referralId: values.referralId,
      });
    } else {
      itemAdd(newItem);
    }
    setPendingAddItem(null);
  };

  const handleEditItem = (item: OrderItem) => {
    setEditItem(item);
  };

  const handleConfirmEditItem = async (values: OrderItemEditValues) => {
    if (!editItem) return;

    itemUpdateById(editItem.id, {
      quantity: values.quantity,
      discountAmount: values.discountAmount,
      discountPercent: values.discountPercent,
      serviceEmployeeIds: values.serviceEmployeeIds,
      consultantId: values.consultantId,
      salesId: values.salesId,
      referralId: values.referralId,
    });
    setEditItem(null);
  };

  const handleRemoveItem = (item: OrderItem) => {
    itemRemoveById(item.id);
  };

  const handleSaveOrder = async () => {
    if (!orderDetails) return;

    setIsSaving(true);
    try {
      const payload = transformOrderDataToApiFormat(state);

      await updateOrder({
        id: orderId,
        data: {
          order_infor: {
            subtotal: state.order.subtotal ?? 0,
            order_discount_total: state.order.order_discount_total ?? 0,
            coupon_code: state.order.coupon_code || undefined,
            coupon_discount_total: state.order.coupon_discount_total ?? 0,
            tax_total: state.order.tax_total ?? 0,
            fee_total: state.order.fee_total ?? 0,
            grand_total: state.order.grand_total ?? 0,
            paid_total: state.order.paid_total ?? 0,
            note: state.order.note ?? null,
            ...(state.order.row_version ? { row_version: state.order.row_version } : {}),
          },
          items: payload.items,
        },
      });

      queryClient.invalidateQueries({ queryKey: ["order-detail", orderId] });
      queryClient.invalidateQueries({ queryKey: ["list-orders"] });
      toast.success("Cập nhật đơn hàng thành công!");
      router.push("/orders");
    } catch (error: any) {
      toast.error(error?.message || "Cập nhật đơn hàng thất bại!");
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusBadge = (status: number) => {
    switch (status) {
      case OrderStatus.Completed:
        return (
          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200">
            <CheckCircle className="w-3 h-3 mr-1" />
            Hoàn thành
          </Badge>
        );
      case OrderStatus.Processing:
        return (
          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200">
            <Clock className="w-3 h-3 mr-1" />
            Đang thực hiện
          </Badge>
        );
      case OrderStatus.Canceled:
        return (
          <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200">
            <X className="w-3 h-3 mr-1" />
            Đã hủy
          </Badge>
        );
      case OrderStatus.Pending:
        return (
          <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200">
            <DollarSign className="w-3 h-3 mr-1" />
            Chưa thanh toán
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
  };

  const getInitials = (name?: string | null) => {
    const safe = (name ?? "").trim();
    if (!safe) return "?";
    return safe
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const isOrderEditable = orderDetails?.status !== OrderStatus.Canceled;

  if (isLoadingOrder) {
    return (
      <div className="min-h-screen bg-background">
        <div className="sticky top-0 z-30 bg-card border-b shadow-sm">
          <div className="px-6 py-4 flex items-center gap-4">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <div className="flex-1">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32 mt-1" />
            </div>
          </div>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-64 rounded-xl" />
              <Skeleton className="h-48 rounded-xl" />
            </div>
            <div className="space-y-4">
              <Skeleton className="h-40 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!orderDetails) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold">Không tìm thấy đơn hàng</h2>
          <p className="text-muted-foreground mt-1">Đơn hàng có thể đã bị xóa hoặc không tồn tại.</p>
          <Button onClick={() => router.push("/orders")} className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Quay lại danh sách
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-card border-b shadow-sm">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/orders")}
              className="h-9 w-9"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Receipt className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-semibold">
                    Chỉnh sửa đơn hàng #{orderDetails.code}
                  </h1>
                  {getStatusBadge(orderDetails.status)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Tạo ngày {getDateTime(orderDetails.created_date, "datetime")}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => router.push("/orders")}
              disabled={isSaving}
            >
              <X className="w-4 h-4 mr-2" />
              Hủy
            </Button>
            <Button
              onClick={handleSaveOrder}
              disabled={!isOrderEditable || isSaving}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </div>
        </div>
      </div>

      {/* Warning for cancelled orders */}
      {orderDetails.status === OrderStatus.Canceled && (
        <div className="mx-6 mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-amber-800">
              Đơn hàng này không thể chỉnh sửa
            </p>
            <p className="text-xs text-amber-700 mt-0.5">
              Đơn hàng đã bị hủy. Bạn không thể thay đổi nội dung.
            </p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Order Items */}
          <div className="lg:col-span-2 space-y-4">
            {/* Order Items Card */}
            <div className="bg-card rounded-xl border shadow-sm">
              <div className="p-4 border-b flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-primary" />
                  <h2 className="font-semibold">Sản phẩm & Dịch vụ</h2>
                  <Badge variant="secondary" className="ml-2">
                    {state.items.length}
                  </Badge>
                </div>
                {isOrderEditable && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsCatalogOpen(true)}
                  >
                    <Package className="w-4 h-4 mr-2" />
                    Thêm sản phẩm
                  </Button>
                )}
              </div>
              <div className="p-4">
                {state.items.length === 0 ? (
                  <div className="text-center py-10">
                    <Package className="h-12 w-12 mx-auto text-muted-foreground/30" />
                    <p className="mt-3 text-sm text-muted-foreground">
                      Chưa có sản phẩm nào trong đơn hàng
                    </p>
                    {isOrderEditable && (
                      <Button
                        variant="outline"
                        className="mt-4 bg-transparent"
                        onClick={() => setIsCatalogOpen(true)}
                      >
                        Thêm sản phẩm
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {state.items.map((item, index) => (
                      <div
                        key={`${item.id}-${index}`}
                        className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                      >
                        <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-violet-600 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Package className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-sm truncate">
                              {item.name}
                            </h4>
                            {item.code && (
                              <Badge variant="outline" className="text-xs">
                                {item.code}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            <span>{formatCurrency(item.price)} x {item.quantity}</span>
                            {(item.discountAmount || item.discountPercent) && (
                              <span className="text-rose-600">
                                {item.discountPercent
                                  ? `-${item.discountPercent}%`
                                  : `-${formatCurrency(item.discountAmount || 0)}`}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm text-violet-600">
                            {formatCurrency(
                              item.price * item.quantity -
                                (item.discountAmount ||
                                  (item.discountPercent
                                    ? (item.price * item.quantity * item.discountPercent) / 100
                                    : 0))
                            )}
                          </p>
                        </div>
                        {isOrderEditable && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleEditItem(item)}
                            >
                              <Search className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                              onClick={() => handleRemoveItem(item)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Summary */}
          <div className="space-y-4">
            {/* Customer Info */}
            <div className="bg-card rounded-xl border shadow-sm p-4">
              <div className="flex items-center gap-2 mb-3">
                <User className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">Thông tin khách hàng</h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
                  <span className="text-white font-bold text-sm">
                    {getInitials(orderDetails.full_name || customer?.full_name)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-sm truncate">
                    {orderDetails.full_name || customer?.full_name || "Khách lẻ"}
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                    <Phone className="w-3 h-3" />
                    {orderDetails.phone_number || customer?.phone_number || "-"}
                  </div>
                </div>
              </div>
            </div>

            {/* Order Info */}
            <div className="bg-card rounded-xl border shadow-sm p-4">
              <div className="flex items-center gap-2 mb-3">
                <Receipt className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">Thông tin đơn hàng</h3>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Hash className="w-3.5 h-3.5" />
                    Mã đơn
                  </span>
                  <span className="font-medium">{orderDetails.code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5" />
                    Chi nhánh
                  </span>
                  <span className="font-medium">#{orderDetails.branch_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5" />
                    Ngày tạo
                  </span>
                  <span className="font-medium">
                    {getDateTime(orderDetails.created_date, "date")}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border border-primary/20 p-4">
              <div className="flex items-center gap-2 mb-3">
                <DollarSign className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">Tổng kết</h3>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tạm tính</span>
                  <span>{formatCurrency(state.order.subtotal || 0)}</span>
                </div>
                {(state.order.line_discount_total || 0) > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Giảm giá dòng</span>
                    <span>-{formatCurrency(state.order.line_discount_total || 0)}</span>
                  </div>
                )}
                {(state.order.order_discount_total || 0) > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Giảm giá đơn</span>
                    <span>-{formatCurrency(state.order.order_discount_total || 0)}</span>
                  </div>
                )}
                {(state.order.coupon_discount_total || 0) > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Coupon</span>
                    <span>-{formatCurrency(state.order.coupon_discount_total || 0)}</span>
                  </div>
                )}
                <Separator className="bg-primary/20" />
                <div className="flex justify-between items-center">
                  <span className="font-semibold">Tổng cộng</span>
                  <span className="font-bold text-xl text-primary">
                    {formatCurrency(state.order.grand_total || 0)}
                  </span>
                </div>
                <Separator className="bg-primary/20" />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Đã thanh toán</span>
                  <span className="text-emerald-600 font-semibold">
                    {formatCurrency(orderDetails.paid_total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Còn nợ</span>
                  <span className={`font-semibold ${
                    (state.order.grand_total || 0) - orderDetails.paid_total > 0
                      ? "text-rose-600"
                      : "text-emerald-600"
                  }`}>
                    {formatCurrency(
                      Math.max(0, (state.order.grand_total || 0) - orderDetails.paid_total)
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Catalog Sheet */}
      <Sheet open={isCatalogOpen} onOpenChange={setIsCatalogOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl p-0">
          <SheetHeader className="px-4 py-3 border-b">
            <SheetTitle>Thêm sản phẩm / Dịch vụ</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col h-[calc(100%-57px)]">
            {/* Tab Buttons */}
            <div className="flex border-b px-4">
              <button
                type="button"
                className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === "services"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => setActiveTab("services")}
              >
                Dịch vụ
              </button>
              <button
                type="button"
                className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === "products"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => setActiveTab("products")}
              >
                Sản phẩm
              </button>
            </div>
            <ScrollArea className="flex-1">
              {activeTab === "services" ? (
                <ServiceList
                  onAdd={handleAddService}
                  branchId={selectedBranchId ?? orderDetails.branch_id}
                />
              ) : (
                <ProductList
                  onAdd={handleAddProduct}
                  branchId={selectedBranchId ?? orderDetails.branch_id}
                />
              )}
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>

      {/* Edit Item Modal */}
      {editItem && (
        <OrderItemEditModal
          open={true}
          onOpenChange={() => setEditItem(null)}
          item={editItem}
          onSave={handleConfirmEditItem}
          onRemove={() => {
            handleRemoveItem(editItem);
            setEditItem(null);
          }}
          branchId={selectedBranchId ?? orderDetails.branch_id}
        />
      )}

      {/* Add Item Modal */}
      {pendingModalItem && (
        <OrderItemEditModal
          open={true}
          onOpenChange={() => setPendingAddItem(null)}
          item={pendingModalItem}
          onSave={handleConfirmAddItem}
          branchId={selectedBranchId ?? orderDetails.branch_id}
        />
      )}
    </div>
  );
}

export default function OrderEditPage() {
  return (
    <ProtectedRoute>
      <OrderFormProvider>
        <Suspense fallback={<Loading />}>
          <OrderEditContent />
        </Suspense>
      </OrderFormProvider>
    </ProtectedRoute>
  );
}
