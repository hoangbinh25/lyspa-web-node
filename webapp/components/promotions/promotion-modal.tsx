"use client";

import { useMemo, useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { DateInputPicker } from "@/components/ui/date-input-picker";
import {
  useCreatePromotion,
  useUpdatePromotion,
} from "@/queries/promotion";
import { queryClient } from "@/queries";
import { toast } from "sonner";
import {
  X,
  Users,
  Building2,
  FileText,
  Tag,
  Search,
  Plus,
  Download,
  Inbox,
  Clock,
  TrendingUp,
  Trash2,
  Percent,
  DollarSign,
} from "lucide-react";
import { GenerateVouchersModal } from "./generate-vouchers-modal";
import { NumberInput } from "../ui/number-input";
import { CreateCouponModal } from "./create-coupon-modal";

interface PromotionModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  promotion?: any;
  branches?: Array<{ id: number; branch_name?: string }>;
  customerGroups?: Array<{ id: number; name?: string }>;
}

interface PromotionCondition {
  id: string;
  from_value: string;
  discount_value: string;
  discount_type: "fixed" | "percentage";
}

const mockVouchers = [
  {
    id: 1,
    code: "FLASH2025-001",
    buyer: "Nguyễn Văn A",
    issued_date: "29/10/2025 14:01",
    expiry_date: "29/12/2025 14:01",
    used_date: "30/10/2025 10:30",
    price: "50,000đ",
    status: "used",
  },
  {
    id: 2,
    code: "FLASH2025-002",
    buyer: "Trần Thị B",
    issued_date: "29/10/2025 14:05",
    expiry_date: "29/12/2025 14:05",
    used_date: "-",
    price: "50,000đ",
    status: "active",
  },
  {
    id: 3,
    code: "FLASH2025-003",
    buyer: "-",
    issued_date: "29/10/2025 14:10",
    expiry_date: "29/12/2025 14:10",
    used_date: "-",
    price: "50,000đ",
    status: "active",
  },
  {
    id: 4,
    code: "FLASH2025-004",
    buyer: "Lê Văn C",
    issued_date: "29/10/2025 15:20",
    expiry_date: "29/12/2025 15:20",
    used_date: "01/11/2025 09:15",
    price: "50,000đ",
    status: "used",
  },
  {
    id: 5,
    code: "FLASH2025-005",
    buyer: "Phạm Thị D",
    issued_date: "30/10/2025 08:30",
    expiry_date: "29/12/2025 08:30",
    used_date: "-",
    price: "50,000đ",
    status: "active",
  },
  {
    id: 6,
    code: "FLASH2025-006",
    buyer: "-",
    issued_date: "30/10/2025 09:45",
    expiry_date: "29/12/2025 09:45",
    used_date: "-",
    price: "50,000đ",
    status: "active",
  },
  {
    id: 7,
    code: "FLASH2025-007",
    buyer: "Hoàng Văn E",
    issued_date: "30/10/2025 11:00",
    expiry_date: "29/12/2025 11:00",
    used_date: "-",
    price: "50,000đ",
    status: "expired",
  },
  {
    id: 8,
    code: "FLASH2025-008",
    buyer: "Vũ Thị F",
    issued_date: "31/10/2025 13:20",
    expiry_date: "29/12/2025 13:20",
    used_date: "02/11/2025 16:45",
    price: "50,000đ",
    status: "used",
  },
];

export function PromotionModal({
  isOpen,
  onClose,
  mode,
  promotion,
  branches = [],
  customerGroups = [],
}: PromotionModalProps) {
  const [activeTab, setActiveTab] = useState<
    "info" | "conditions" | "apply" | "vouchers"
  >("info");
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [voucherSearch, setVoucherSearch] = useState("");
  const [voucherStatusFilter, setVoucherStatusFilter] = useState("all");

  const [conditions, setConditions] = useState<PromotionCondition[]>([
    { id: "1", from_value: "0", discount_value: "", discount_type: "fixed" },
  ]);

  const [formData, setFormData] = useState({
    name: "",
    code: "", // This is not used in the API, but kept for UI.
    from_date: null as Date | null,
    to_date: null as Date | null,
    customer_group: "", // This is mapped to customer_id in API
    branch: "", // This is mapped to branch_id in API
    note: "",
    status: "active" as "active" | "inactive", // Mapped to is_active
    discount_type: "percentage" as "percentage" | "fixed", // This is for the main discount value, not conditions
    discount_value: "", // Mapped to sell_price
    max_discount: "", // Not used in current API structure
    min_order_value: "", // Mapped to conditions.from_price
    usage_limit: "", // Not used in current API structure
    usage_per_customer: "", // Not used in current API structure
    apply_with_other: false, // Mapped to is_group_vouchers_to_order
    auto_apply: false, // Not used in current API structure
    apply_all_branches: true, // Mapped to apply_all_branches
    apply_specific_branch: false, // Controls visibility of branch select
    apply_all_customers: true, // Mapped to apply_all_customers
    apply_customer_group: false, // Controls visibility of customer_group select
    apply_all_accounts: true, // Mapped to apply_all_accounts
    apply_specific_account: false, // Controls visibility of account select
  });

  const { mutate: createPromotion, isPending: isCreating } =
    useCreatePromotion();
  const { mutate: updatePromotion, isPending: isUpdating } =
    useUpdatePromotion();

  const couponsData = promotion?.coupon_infos || [];

  useEffect(() => {
    if (mode === "edit" && promotion) {
      setFormData({
        name: promotion.name || "",
        code: promotion.code || "",
        from_date: promotion.start_at ? new Date(promotion.start_at) : null,
        to_date: promotion.end_at ? new Date(promotion.end_at) : null,
        customer_group: promotion.customer_id
          ? promotion.customer_id.toString()
          : "",
        branch: promotion.branch_id ? promotion.branch_id.toString() : "",
        note: promotion.note || "",
        status: promotion.is_active ? "active" : "inactive",
        discount_type: "percentage", // This is not directly mapped from promotion, and not used in conditions
        discount_value: promotion.sell_price
          ? promotion.sell_price.toString()
          : "",
        max_discount: promotion.max_discount || "",
        min_order_value: promotion.min_order_value || "",
        usage_limit: promotion.usage_limit || "",
        usage_per_customer: promotion.usage_per_customer || "",
        apply_with_other: promotion.is_group_vouchers_to_order || false,
        auto_apply: promotion.auto_apply || false,
        apply_all_branches: promotion.apply_all_branches ?? true,
        apply_specific_branch:
          promotion.branch_id !== null && !promotion.apply_all_branches,
        apply_all_customers: promotion.apply_all_customers ?? true,
        apply_customer_group:
          promotion.customer_id !== null && !promotion.apply_all_customers,
        apply_all_accounts: promotion.apply_all_accounts ?? true,
        apply_specific_account:
          promotion.account_id !== null && !promotion.apply_all_accounts,
      });
      // Load promotion conditions if available
      if (promotion.promotion_conditions) {
        setConditions(
          promotion.promotion_conditions.map((c: any, index: number) => ({
            id: (index + 1).toString(), // Generate ID from index instead of using c.id
            from_value: c.from_price.toString(),
            discount_value: c.value.toString(),
            discount_type: c.type === 0 ? "fixed" : "percentage", // Use c.type instead of c.type_name
          }))
        );
      } else {
        setConditions([
          {
            id: "1",
            from_value: "0",
            discount_value: "",
            discount_type: "fixed",
          },
        ]);
      }
    } else {
      setFormData({
        name: "",
        code: "",
        from_date: null,
        to_date: null,
        customer_group: "",
        branch: "",
        note: "",
        status: "active",
        discount_type: "percentage",
        discount_value: "",
        max_discount: "",
        min_order_value: "",
        usage_limit: "",
        usage_per_customer: "",
        apply_with_other: false,
        auto_apply: false,
        apply_all_branches: true,
        apply_specific_branch: false,
        apply_all_customers: true,
        apply_customer_group: false,
        apply_all_accounts: true,
        apply_specific_account: false,
      });
      setConditions([
        {
          id: "1",
          from_value: "0",
          discount_value: "",
          discount_type: "fixed",
        },
      ]);
    }
  }, [mode, promotion, isOpen]);

  //reset active tab when modal is closed
  useEffect(() => {
    if (!isOpen) {
      setActiveTab("info");
    }
  }, [isOpen]);

  const canAccessVouchers = mode === "edit" && Boolean(promotion?.id);
  const steps = useMemo(
    () => (canAccessVouchers ? ["info", "conditions", "apply", "vouchers"] : ["info", "conditions", "apply"]),
    [canAccessVouchers],
  );
  const currentStepIndex = steps.indexOf(activeTab);

  useEffect(() => {
    if (!canAccessVouchers && activeTab === "vouchers") {
      setActiveTab("info");
    }
  }, [canAccessVouchers, activeTab]);

  const hasValidInfo = () => Boolean(formData.name?.trim());

  const getValidConditions = () => {
    return conditions.filter((c) => c.discount_value !== "" && !isNaN(Number(c.from_value)) && !isNaN(Number(c.discount_value)));
  };

  const hasValidConditions = () => getValidConditions().length > 0;

  const hasValidApply = () => {
    if (!formData.from_date || !formData.to_date) return false;
    if (formData.apply_specific_branch && !formData.branch) return false;
    if (formData.apply_customer_group && !formData.customer_group) return false;
    return true;
  };

  const canMoveNext = () => {
    switch (activeTab) {
      case "info":
        return hasValidInfo();
      case "conditions":
        return hasValidConditions();
      case "apply":
        return hasValidApply();
      default:
        return true;
    }
  };

  const goNext = () => {
    if (!canMoveNext()) {
      toast.error("Vui lòng hoàn tất bước hiện tại trước khi tiếp tục.");
      return;
    }
    const nextStep = steps[currentStepIndex + 1];
    if (nextStep) setActiveTab(nextStep as typeof activeTab);
  };

  const goBack = () => {
    const prevStep = steps[currentStepIndex - 1];
    if (prevStep) setActiveTab(prevStep as typeof activeTab);
  };

  const addCondition = () => {
    const newId = (
      Math.max(0, ...conditions.map((c) => Number.parseInt(c.id))) + 1
    ).toString();
    setConditions([
      ...conditions,
      {
        id: newId,
        from_value: "0",
        discount_value: "",
        discount_type: "fixed",
      },
    ]);
  };

  const removeCondition = (id: string) => {
    if (conditions.length > 1) {
      setConditions(conditions.filter((c) => c.id !== id));
    }
  };

  const updateCondition = (
    id: string,
    field: keyof PromotionCondition,
    value: string
  ) => {
    setConditions(
      conditions.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.from_date || !formData.to_date) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }

    const validConditions = getValidConditions();
    for (const condition of validConditions) {
      if (isNaN(Number.parseFloat(condition.from_value))) {
        toast.error(
          `Giá trị "Từ" của điều kiện không hợp lệ: ${condition.from_value}`
        );
        return;
      }
      if (isNaN(Number.parseFloat(condition.discount_value))) {
        toast.error(
          `Giá trị giảm giá của điều kiện không hợp lệ: ${condition.discount_value}`
        );
        return;
      }
    }

    const body = {
      name: formData.name,
      is_active: formData.status === "active",
      start_at: formData.from_date.toISOString(),
      end_at: formData.to_date.toISOString(),
      sell_price: formData.discount_value
        ? Number.parseFloat(formData.discount_value)
        : 0,
      note: formData.note || "",
      is_group_vouchers_to_order: formData.apply_with_other,
      apply_all_branches: formData.apply_all_branches,
      branch_id:
        !formData.apply_all_branches && formData.branch
          ? Number.parseInt(formData.branch)
          : null,
      apply_all_customers: formData.apply_all_customers,
      customer_id:
        !formData.apply_all_customers && formData.customer_group
          ? Number.parseInt(formData.customer_group)
          : null,
      apply_all_accounts: formData.apply_all_accounts,
      account_id: !formData.apply_all_accounts ? 0 : 0,
      promotion_conditions: validConditions.map((c) => ({
        from_price: Number.parseFloat(c.from_value),
        type: c.discount_type === "fixed" ? 0 : 1,
        type_name: c.discount_type === "fixed" ? "VND" : "%",
        value: Number.parseFloat(c.discount_value),
      })),
    };

    console.log(" Submitting promotion data:", body);

    if (mode === "create") {
      createPromotion(body, {
        onSuccess: () => {
          toast.success("Tạo chương trình khuyến mại thành công");
          queryClient.invalidateQueries({ queryKey: ["promotion-list"] });
          onClose();
        },
        onError: (error: any) => {
          console.error(" Create promotion error:", error);
          toast.error(
            `Tạo chương trình khuyến mại thất bại: ${
              error.message || "Lỗi không xác định"
            }`
          );
        },
      });
    } else {
      updatePromotion(
        { ...body, id: promotion.id },
        {
          onSuccess: () => {
            toast.success("Cập nhật chương trình khuyến mại thành công");
            queryClient.invalidateQueries({ queryKey: ["promotion-list"] });
            onClose();
          },
          onError: (error: any) => {
            console.error(" Update promotion error:", error);
            toast.error(
              `Cập nhật chương trình khuyến mại thất bại: ${
                error.message || "Lỗi không xác định"
              }`
            );
          },
        }
      );
    }
  };

  const filteredCoupons =
    couponsData.filter((coupon) => {
      const matchesPromotion = promotion?.id
        ? coupon.promotion_program_id === promotion.id
        : false;
      const matchesSearch = coupon.code
        .toLowerCase()
        .includes(voucherSearch.toLowerCase());
      const matchesStatus =
        voucherStatusFilter === "all" ||
        (voucherStatusFilter === "active" && coupon.status === 1) ||
        (voucherStatusFilter === "used" && coupon.used_at !== null) ||
        (voucherStatusFilter === "expired" && coupon.status === 2);
      return matchesPromotion && matchesSearch && matchesStatus;
    }) || [];

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPrice = (price: number | null) => {
    if (price === null || price === 0) return "-";
    return `${price.toLocaleString("vi-VN")}đ`;
  };

  const getStatusBadge = (status: number, usedAt: string | null) => {
    if (usedAt) {
      return "bg-gray-100 text-gray-700 border-gray-200";
    }
    switch (status) {
      case 1:
        return "bg-green-100 text-green-700 border-green-200";
      case 2:
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getStatusText = (status: number, usedAt: string | null) => {
    if (usedAt) {
      return "Đã dùng";
    }
    switch (status) {
      case 1:
        return "Đã dùng";
      case 2:
        return "Hoạt động";
      case 3:
        return "Hết hạn";
      default:
        return "Không xác định";
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent
          showCloseButton={false}
          className="!max-w-none w-[60vw] max-h-[92vh] overflow-hidden flex flex-col p-0 gap-0 bg-gradient-to-br from-blue-50/20 via-indigo-50/10 to-blue-50/20"
        >
          {/* Header - Added vibrant gradient background and colorful icon */}
          <DialogHeader className="flex-shrink-0 px-6 pt-5 pb-4 border-b border-blue-200/50 bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-600">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-bold text-white flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-lg shadow-blue-900/30 border border-white/30">
                  <Tag className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-lg">
                    {mode === "create"
                      ? "Thêm mới chương trình khuyến mại"
                      : "Chỉnh sửa chương trình khuyến mại"}
                  </div>
                  <div className="text-xs font-normal text-blue-100 mt-0.5">
                    Quản lý các chương trình ưu đãi và giảm giá
                  </div>
                </div>
              </DialogTitle>
              <button
                onClick={onClose}
                className="text-white/80 hover:text-white hover:bg-white/20 rounded-lg p-2 transition-all duration-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </DialogHeader>

          <div className="flex space-x-1 border-b border-gray-200/80 px-6 mt-4 bg-white/80 backdrop-blur-sm">
            <button
              onClick={() => setActiveTab("info")}
              className={`pb-3 px-4 text-sm font-semibold transition-all duration-200 relative ${
                activeTab === "info"
                  ? "text-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <div className="flex items-center gap-2">
                <FileText
                  className={`w-4 h-4 ${
                    activeTab === "info" ? "text-blue-600" : ""
                  }`}
                />
                Thông tin
              </div>
              {activeTab === "info" && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full shadow-md shadow-blue-400/40" />
              )}
            </button>
            <button
              onClick={() => hasValidInfo() && setActiveTab("conditions")}
              disabled={!hasValidInfo()}
              className={`pb-3 px-4 text-sm font-semibold transition-all duration-200 relative ${
                activeTab === "conditions"
                  ? "text-purple-600"
                  : "text-gray-500 hover:text-gray-700"
              } ${!hasValidInfo() ? "cursor-not-allowed opacity-60 hover:text-gray-500" : ""}`}
            >
              <div className="flex items-center gap-2">
                <Percent
                  className={`w-4 h-4 ${
                    activeTab === "conditions" ? "text-purple-600" : ""
                  }`}
                />
                Điều kiện
              </div>
              {activeTab === "conditions" && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full shadow-md shadow-purple-400/40" />
              )}
            </button>
            <button
              onClick={() => hasValidInfo() && hasValidConditions() && setActiveTab("apply")}
              disabled={!hasValidInfo() || !hasValidConditions()}
              className={`pb-3 px-4 text-sm font-semibold transition-all duration-200 relative ${
                activeTab === "apply"
                  ? "text-indigo-600"
                  : "text-gray-500 hover:text-gray-700"
              } ${!hasValidInfo() || !hasValidConditions() ? "cursor-not-allowed opacity-60 hover:text-gray-500" : ""}`}
            >
              <div className="flex items-center gap-2">
                <TrendingUp
                  className={`w-4 h-4 ${
                    activeTab === "apply" ? "text-indigo-600" : ""
                  }`}
                />
                Áp dụng
              </div>
              {activeTab === "apply" && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full shadow-md shadow-indigo-400/40" />
              )}
            </button>
            <button
              onClick={() => hasValidApply() && canAccessVouchers && setActiveTab("vouchers")}
              disabled={!canAccessVouchers || !hasValidApply()}
              className={`pb-3 px-4 text-sm font-semibold transition-all duration-200 relative ${
                activeTab === "vouchers"
                  ? "text-emerald-600"
                  : "text-gray-500 hover:text-gray-700"
              } ${!canAccessVouchers || !hasValidApply() ? "cursor-not-allowed opacity-60 hover:text-gray-500" : ""}`}
            >
              <div className="flex items-center gap-2">
                <Tag
                  className={`w-4 h-4 ${
                    activeTab === "vouchers" ? "text-emerald-600" : ""
                  }`}
                />
                Danh sách voucher
              </div>
              {activeTab === "vouchers" && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-green-500 rounded-full shadow-md shadow-emerald-400/40" />
              )}
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {activeTab === "info" && (
              <div className="space-y-6 max-w-4xl">
                {/* Row 1: Code and Status - Added colorful background and border */}
                <div className="grid grid-cols-2 gap-6 p-5 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200/50 shadow-sm">
                  <div>
                    <Label
                      htmlFor="code"
                      className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-1"
                    >
                      <Tag className="w-3.5 h-3.5 text-blue-600" />
                      Mã chương trình giảm giá
                      <span className="text-blue-400 text-xs">ⓘ</span>
                    </Label>
                    <Input
                      id="code"
                      value={formData.code}
                      onChange={(e) =>
                        setFormData({ ...formData, code: e.target.value })
                      }
                      placeholder="Tự động tạo"
                      disabled={mode === "edit"}
                      className="h-10 border-blue-300 bg-white disabled:bg-blue-50/50 rounded-md focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-blue-900 mb-2 block flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                      Trạng thái
                    </Label>
                    <RadioGroup
                      value={formData.status}
                      onValueChange={(value: "active" | "inactive") =>
                        setFormData({ ...formData, status: value })
                      }
                      className="flex items-center gap-6 h-10"
                    >
                      <div className="flex items-center space-x-2 bg-white/60 px-3 py-2 rounded-lg border border-orange-200">
                        <RadioGroupItem
                          value="active"
                          id="active"
                          className="border-orange-400 text-orange-500"
                        />
                        <Label
                          htmlFor="active"
                          className="font-semibold cursor-pointer text-sm text-orange-700"
                        >
                          Kích hoạt
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2 bg-white/60 px-3 py-2 rounded-lg border border-gray-200">
                        <RadioGroupItem
                          value="inactive"
                          id="inactive"
                          className="border-gray-400 text-gray-500"
                        />
                        <Label
                          htmlFor="inactive"
                          className="font-semibold cursor-pointer text-sm text-gray-700"
                        >
                          Chưa áp dụng
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                </div>

                {/* Row 2: Name and Total Amount - Added green gradient background */}
                <div className="grid grid-cols-2 gap-6 p-5 bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl border border-emerald-200/50 shadow-sm">
                  <div>
                    <Label
                      htmlFor="name"
                      className="text-sm font-semibold text-green-900 mb-2 block flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-green-600" />
                      Tên chương trình giảm giá
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder=""
                      className="h-10 border-green-300 focus:border-green-500 focus:ring-2 rounded-md focus:ring-green-200 bg-white"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="note"
                      className="text-sm font-semibold text-purple-900 mb-2 flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-purple-600" />
                      Ghi chú
                    </Label>
                    <Input
                      id="note"
                      value={formData.note}
                      onChange={(e) =>
                        setFormData({ ...formData, note: e.target.value })
                      }
                      placeholder="Nhập ghi chú"
                      className="h-10 border-purple-300 focus:border-purple-500 rounded-md focus:ring-2 focus:ring-purple-200 bg-white"
                    />
                  </div>
                  {/* <div>
                    <Label
                      htmlFor="min_order_value"
                      className="text-sm font-semibold text-green-900 mb-2 flex items-center gap-1"
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-green-600" />
                      Tổng tiền hàng
                      <span className="text-green-400 text-xs">ⓘ</span>
                    </Label>
                    <NumberInput
                      value={formData.min_order_value}
                      onChange={(value) =>
                        setFormData({
                          ...formData,
                          min_order_value: value.toString(),
                        })
                      }
                      isMoney
                      className="bg-white"
                    />
                  </div> */}
                </div>

                {/* Row 3: Discount Value and Note - Replaced denomination and voucher value */}
                {/* <div className="grid grid-cols-2 gap-6 p-5 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl border border-indigo-200/50 shadow-sm">
                  <div>
                    <Label className="text-sm font-semibold text-purple-900 mb-2 flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-purple-600" />
                      Giá trị giảm giá
                      <span className="text-purple-400 text-xs">ⓘ</span>
                    </Label>
                    <div className="flex gap-2">
                      <NumberInput
                        value={formData.discount_value}
                        onChange={(value) =>
                          setFormData({
                            ...formData,
                            discount_value: value.toString(),
                          })
                        }
                        isMoney
                        className="flex-1 bg-white"
                      />

                      <div className="flex shrink-0 rounded-md border border-slate-200 overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, discount_type: "percentage" })
                          }
                          className={`px-3 py-2.5 text-sm font-medium transition-colors ${
                            formData.discount_type === "percentage"
                              ? "bg-blue-500 text-white"
                              : "bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <Percent className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, discount_type: "fixed" })
                          }
                          className={`px-3 py-2.5 text-sm font-medium transition-colors border-l border-slate-200 ${
                            formData.discount_type === "fixed"
                              ? "bg-green-500 text-white"
                              : "bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <DollarSign className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div>
                    <Label
                      htmlFor="note"
                      className="text-sm font-semibold text-purple-900 mb-2 flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-purple-600" />
                      Ghi chú
                    </Label>
                    <Input
                      id="note"
                      value={formData.note}
                      onChange={(e) =>
                        setFormData({ ...formData, note: e.target.value })
                      }
                      placeholder="Nhập ghi chú"
                      className="h-10 border-purple-300 focus:border-purple-500 rounded-md focus:ring-2 focus:ring-purple-200 bg-white"
                    />
                  </div>
                </div> */}

                {/* Checkbox - Added colorful background */}
                <div className="pt-4 border-t border-dashed border-blue-200 bg-gradient-to-r from-blue-50/30 to-indigo-50/30 p-4 rounded-xl">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      id="apply_with_other"
                      checked={formData.apply_with_other}
                      onCheckedChange={(checked) =>
                        setFormData({
                          ...formData,
                          apply_with_other: checked as boolean,
                        })
                      }
                      className="w-5 h-5 border-2 border-blue-400 data-[state=checked]:bg-gradient-to-br data-[state=checked]:from-blue-500 data-[state=checked]:to-indigo-500"
                    />
                    <Label
                      htmlFor="apply_with_other"
                      className="text-sm font-semibold text-blue-900 cursor-pointer flex items-center gap-1"
                    >
                      Áp dụng gộp nhiều voucher trên một hóa đơn.
                      <span className="text-blue-400 text-xs">ⓘ</span>
                    </Label>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "conditions" && (
              <div className="space-y-5 max-w-4xl">
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                  <div className="flex items-center gap-2 mb-5 pb-3 border-b border-gray-200">
                    <Percent className="w-5 h-5 text-purple-600" />
                    <h3 className="font-bold text-base text-gray-900">
                      Điều kiện
                    </h3>
                  </div>

                  <div className="space-y-3">
                    {conditions.map((condition, index) => (
                      <div
                        key={condition.id}
                        className="bg-gradient-to-r from-blue-50/30 to-purple-50/30 rounded-xl p-4 border border-blue-100"
                      >
                        <div className="grid grid-cols-12 gap-4 items-center">
                          <div className="col-span-5">
                            <Label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                              Từ
                            </Label>
                            {/* CHANGE> Use individual condition's from_value */}
                            <NumberInput
                              value={condition.from_value}
                              onChange={(value) =>
                                updateCondition(
                                  condition.id,
                                  "from_value",
                                  value.toString()
                                )
                              }
                              isMoney
                            />
                          </div>

                          <div className="col-span-6">
                            <Label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                              Giảm giá
                            </Label>
                            <div className="flex gap-2">
                              {/* CHANGE> Use individual condition's discount_value and discount_type */}
                              <NumberInput
                                value={condition.discount_value}
                                onChange={(value) =>
                                  updateCondition(
                                    condition.id,
                                    "discount_value",
                                    value.toString()
                                  )
                                }
                                isMoney={condition.discount_type === "fixed"}
                                maxDecimal={
                                  condition.discount_type === "percentage" ? 2 : 0
                                }
                                className="flex-1 bg-white"
                              />

                              <div className="flex shrink-0 rounded-md border border-slate-200 overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCondition(
                                      condition.id,
                                      "discount_type",
                                      "percentage"
                                    )
                                  }
                                  className={`px-3 py-2.5 text-sm font-medium transition-colors ${
                                    condition.discount_type === "percentage"
                                      ? "bg-blue-500 text-white"
                                      : "bg-white text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  <Percent className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCondition(
                                      condition.id,
                                      "discount_type",
                                      "fixed"
                                    )
                                  }
                                  className={`px-3 py-2.5 text-sm font-medium transition-colors border-l border-slate-200 ${
                                    condition.discount_type === "fixed"
                                      ? "bg-green-500 text-white"
                                      : "bg-white text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  <DollarSign className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="col-span-1 flex self-end justify-end">
                            <button
                              type="button"
                              onClick={() => removeCondition(condition.id)}
                              disabled={conditions.length === 1}
                              className="w-10 h-10 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors border border-red-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={addCondition}
                    className="mt-4 h-10 border-dashed border-2 border-blue-300 hover:border-blue-500 hover:bg-blue-50 text-blue-600 font-semibold w-full transition-all duration-200 bg-transparent"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Thêm điều kiện
                  </Button>
                </div>
              </div>
            )}

            {activeTab === "apply" && (
              <div className="space-y-5 max-w-6xl mx-auto">
                {/* Time Application Card */}
                <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow duration-200">
                  <div className="px-5 py-3.5 border-b border-gray-100 bg-gradient-to-r from-purple-50/50 to-transparent">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-sm">
                        <Clock className="w-4 h-4 text-white" />
                      </div>
                      <h3 className="font-bold text-sm text-gray-900">
                        Thời gian áp dụng
                      </h3>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center space-x-4">
                      <RadioGroup
                        value={
                          formData.from_date && formData.to_date
                            ? "always"
                            : "custom"
                        }
                        className="flex items-center"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem
                            className="border border-orange-300 "
                            id="always"
                          />
                          <Label
                            htmlFor="always"
                            className="font-medium text-sm"
                          >
                            Hiệu lực từ
                          </Label>
                        </div>
                      </RadioGroup>
                      <DateInputPicker
                        value={formData.from_date}
                        onChange={(date) =>
                          setFormData({ ...formData, from_date: date })
                        }
                        placeholder="Chọn ngày"
                        displayFormat="dd/MM/yyyy"
                        inputClassName="h-9 w-44"
                      />
                      <span className="text-sm text-gray-600 font-medium">
                        Đến
                      </span>
                      <DateInputPicker
                        value={formData.to_date}
                        onChange={(date) =>
                          setFormData({ ...formData, to_date: date })
                        }
                        placeholder="Chọn ngày"
                        minDate={formData.from_date || undefined}
                        displayFormat="dd/MM/yyyy"
                        inputClassName="h-9 w-44"
                      />
                    </div>
                  </div>
                </div>

                {/* Application Scope Card */}
                <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow duration-200">
                  <div className="px-5 py-3.5 border-b border-gray-100 bg-gradient-to-r from-orange-50/50 to-transparent">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-sm">
                        <Users className="w-4 h-4 text-white" />
                      </div>
                      <h3 className="font-bold text-sm text-gray-900">
                        Phạm vi áp dụng
                      </h3>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="grid grid-cols-2 gap-6">
                      {/* Branch */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 mb-3">
                          <Building2 className="w-4 h-4 text-orange-600" />
                          <span className="text-sm font-semibold text-gray-700">
                            Chi nhánh
                          </span>
                        </div>
                        <RadioGroup
                          value={
                            formData.apply_all_branches ? "all" : "specific"
                          }
                          onValueChange={(value) =>
                            setFormData({
                              ...formData,
                              apply_all_branches: value === "all",
                              apply_specific_branch: value === "specific",
                            })
                          }
                          className="space-y-2.5"
                        >
                          <div className="flex items-center space-x-2 bg-gray-50 rounded-lg p-3 border border-gray-200 hover:border-blue-300 transition-colors">
                            <RadioGroupItem
                              className="border border-orange-300"
                              value="all"
                              id="all_branches"
                            />
                            <Label
                              htmlFor="all_branches"
                              className="font-medium text-sm cursor-pointer flex-1"
                            >
                              Toàn hệ thống
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2 bg-gray-50 rounded-lg p-3 border border-gray-200 hover:border-blue-300 transition-colors">
                            <RadioGroupItem
                              className="border border-orange-300"
                              value="specific"
                              id="specific_branch"
                            />
                            <Label
                              htmlFor="specific_branch"
                              className="font-medium text-sm cursor-pointer flex-1"
                            >
                              Chi nhánh
                            </Label>
                          </div>
                        </RadioGroup>
                        {formData.apply_specific_branch && (
                          <Select
                            value={formData.branch}
                            onValueChange={(value) =>
                              setFormData({ ...formData, branch: value })
                            }
                          >
                            <SelectTrigger className="h-9 mt-2">
                              <SelectValue placeholder="Chọn chi nhánh áp dụng ..." />
                            </SelectTrigger>
                            <SelectContent>
                              {branches.length === 0 && (
                                <SelectItem value="no-branches" disabled>
                                  Không có chi nhánh
                                </SelectItem>
                              )}
                              {branches.map((branch) => (
                                <SelectItem key={branch.id} value={branch.id.toString()}>
                                  {branch.branch_name || `Chi nhánh #${branch.id}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>

                      {/* Customer */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 mb-3">
                          <Users className="w-4 h-4 text-orange-600" />
                          <span className="text-sm font-semibold text-gray-700">
                            Khách hàng
                          </span>
                        </div>
                        <RadioGroup
                          value={
                            formData.apply_all_customers ? "all" : "specific"
                          }
                          onValueChange={(value) =>
                            setFormData({
                              ...formData,
                              apply_all_customers: value === "all",
                              apply_customer_group: value === "specific",
                            })
                          }
                          className="space-y-2.5"
                        >
                          <div className="flex items-center space-x-2 bg-gray-50 rounded-lg p-3 border border-gray-200 hover:border-blue-300 transition-colors">
                            <RadioGroupItem
                              className="border border-orange-300"
                              value="all"
                              id="all_customers"
                            />
                            <Label
                              htmlFor="all_customers"
                              className="font-medium text-sm cursor-pointer flex-1"
                            >
                              Toàn bộ khách hàng
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2 bg-gray-50 rounded-lg p-3 border border-gray-200 hover:border-blue-300 transition-colors">
                            <RadioGroupItem
                              className="border border-orange-300"
                              value="specific"
                              id="customer_group_radio"
                            />
                            <Label
                              htmlFor="customer_group_radio"
                              className="font-medium text-sm cursor-pointer flex-1"
                            >
                              Nhóm khách hàng
                            </Label>
                          </div>
                        </RadioGroup>
                        {formData.apply_customer_group && (
                          <Select
                            value={formData.customer_group}
                            onValueChange={(value) =>
                              setFormData({
                                ...formData,
                                customer_group: value,
                              })
                            }
                          >
                            <SelectTrigger className="h-9 mt-2">
                              <SelectValue placeholder="Chọn nhóm khách hàng áp dụng ..." />
                            </SelectTrigger>
                            <SelectContent>
                              {customerGroups.length === 0 && (
                                <SelectItem value="no-groups" disabled>
                                  Không có nhóm khách hàng
                                </SelectItem>
                              )}
                              {customerGroups.map((group) => (
                                <SelectItem key={group.id} value={group.id.toString()}>
                                  {group.name || `Nhóm #${group.id}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>

                      {/* Account */}
                      <div className="space-y-3 col-span-2">
                        <div className="flex items-center gap-2 mb-3">
                          <FileText className="w-4 h-4 text-orange-600" />
                          <span className="text-sm font-semibold text-gray-700">
                            Tài khoản tạo
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <RadioGroup
                            value={
                              formData.apply_all_accounts ? "all" : "specific"
                            }
                            onValueChange={(value) =>
                              setFormData({
                                ...formData,
                                apply_all_accounts: value === "all",
                                apply_specific_account: value === "specific",
                              })
                            }
                            className="space-y-2.5"
                          >
                            <div className="flex items-center space-x-2 bg-gray-50 rounded-lg p-3 border border-gray-200 hover:border-blue-300 transition-colors">
                              <RadioGroupItem
                                className="border border-orange-300"
                                value="all"
                                id="all_accounts"
                              />
                              <Label
                                htmlFor="all_accounts"
                                className="font-medium text-sm cursor-pointer flex-1"
                              >
                                Toàn bộ tài khoản tạo
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2 bg-gray-50 rounded-lg p-3 border border-gray-200 hover:border-blue-300 transition-colors">
                              <RadioGroupItem
                                className="border border-orange-300"
                                value="specific"
                                id="specific_account"
                              />
                              <Label
                                htmlFor="specific_account"
                                className="font-medium text-sm cursor-pointer flex-1"
                              >
                                Tài khoản tạo
                              </Label>
                            </div>
                          </RadioGroup>
                          {formData.apply_specific_account && (
                            <Select>
                              <SelectTrigger className="h-9">
                                <SelectValue placeholder="Chọn tài khoản tạo áp dụng ..." />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="account1">
                                  Tài khoản 1
                                </SelectItem>
                                <SelectItem value="account2">
                                  Tài khoản 2
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "vouchers" && (
              <div className="space-y-5 max-w-7xl mx-auto">
                {/* Search and Actions Card */}
                <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow duration-200 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Tìm kiếm mã voucher"
                        value={voucherSearch}
                        onChange={(e) => setVoucherSearch(e.target.value)}
                        className="pl-10 h-10 border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <Select
                        value={voucherStatusFilter}
                        onValueChange={setVoucherStatusFilter}
                      >
                        <SelectTrigger className="w-32 h-10 border-gray-300">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Tất cả</SelectItem>
                          <SelectItem value="active">Kích hoạt</SelectItem>
                          <SelectItem value="used">Đã dùng</SelectItem>
                          <SelectItem value="expired">Hết hạn</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        onClick={() => setIsGenerateModalOpen(true)}
                        disabled={!canAccessVouchers}
                        className="bg-gradient-to-r from-[#10b981] to-[#059669] text-white hover:from-[#059669] hover:to-[#047857] h-10 shadow-lg shadow-green-500/30 disabled:opacity-50"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Tạo voucher
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Table Card */}
                <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden">
                  <table className="w-full">
                      <thead className="bg-gradient-to-r from-gray-50 to-blue-50/30 border-b border-gray-200">
                        <tr>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            <Checkbox />
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Mã voucher
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Mã đơn hàng
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Ngày phát hành
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Ngày hết hạn
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Ngày sử dụng
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Giá bán
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Trạng thái
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCoupons.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="text-center py-16">
                              <div className="flex flex-col items-center justify-center text-gray-400">
                                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                                  <Inbox className="w-8 h-8 text-gray-400" />
                                </div>
                                <p className="font-semibold text-base text-gray-600 mb-1">
                                  {mode === "create"
                                    ? "Chưa có voucher nào"
                                    : "Không tìm thấy kết quả nào phù hợp"}
                                </p>
                                <p className="text-sm text-gray-500">
                                  {mode === "create"
                                    ? "Tạo chương trình trước để sinh voucher"
                                    : "Thử điều chỉnh bộ lọc hoặc tìm kiếm của bạn"}
                                </p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          filteredCoupons.map((coupon) => (
                            <tr
                              key={coupon.id}
                              className="border-b border-gray-100 hover:bg-blue-50/30 transition-colors"
                            >
                              <td className="p-4">
                                <Checkbox />
                              </td>
                              <td className="p-4">
                                <span className="font-semibold text-sm text-gray-900">
                                  {coupon.code}
                                </span>
                              </td>
                              <td className="p-4">
                                <span className="text-sm text-gray-700">
                                  {coupon.order_id || "-"}
                                </span>
                              </td>
                              <td className="p-4">
                                <span className="text-sm text-gray-600">
                                  {formatDate(coupon.issued_at)}
                                </span>
                              </td>
                              <td className="p-4">
                                <span className="text-sm text-gray-600">
                                  {formatDate(coupon.expire_at)}
                                </span>
                              </td>
                              <td className="p-4">
                                <span className="text-sm text-gray-600">
                                  {formatDate(coupon.used_at)}
                                </span>
                              </td>
                              <td className="p-4">
                                <span className="text-sm font-semibold text-gray-900">
                                  {formatPrice(coupon.sold_price)}
                                </span>
                              </td>
                              <td className="p-4">
                                <span
                                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusBadge(
                                    coupon.status,
                                    coupon.used_at
                                  )}`}
                                >
                                  {getStatusText(coupon.status, coupon.used_at)}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                  </table>
                </div>

                {/* Pagination Card */}
                <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-gray-600 font-medium">
                        Tổng số: {filteredCoupons.length} voucher
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      className="text-gray-600 h-9 border-gray-300 hover:bg-gray-50 bg-transparent"
                      disabled={filteredCoupons.length === 0}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Xuất file
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer - Added gradient background and colorful buttons */}
          <div className="flex justify-between px-6 py-4 border-t border-gray-200/80 flex-shrink-0 bg-gradient-to-r from-gray-50 to-blue-50/20">
            <Button
              variant="outline"
              onClick={onClose}
              className="h-10 px-6 border border-gray-300 hover:border-gray-400 font-semibold bg-white flex items-center gap-2 transition-all duration-200"
            >
              <X className="w-4 h-4" />
              Bỏ qua
            </Button>
            <div className="flex items-center gap-3">
              {currentStepIndex > 0 && (
                <Button
                  variant="outline"
                  onClick={goBack}
                  className="h-10 px-5 border border-gray-300 hover:border-gray-400 font-semibold bg-white"
                >
                  Quay lại
                </Button>
              )}
              {currentStepIndex < steps.length - 1 ? (
                <Button
                  onClick={goNext}
                  className="h-10 px-5 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold shadow-lg shadow-blue-500/30 transition-all duration-200"
                >
                  Tiếp tục
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={isCreating || isUpdating}
                  className="h-10 px-6 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white font-semibold flex items-center gap-2 shadow-lg shadow-emerald-500/30 transition-all duration-200"
                >
                  <Tag className="w-4 h-4" />
                  Lưu (F9)
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* <GenerateVouchersModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        batchId={promotion?.id || 0}
      /> */}
      <CreateCouponModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        promotionProgramId={promotion?.id || 0}
      />
    </>
  );
}
