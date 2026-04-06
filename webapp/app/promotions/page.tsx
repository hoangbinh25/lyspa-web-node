"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus,
  ChevronDown,
  ChevronRight,
  Search,
  Calendar,
  Users,
  Building2,
  Tag,
  TrendingUp,
  Percent,
  DollarSign,
} from "lucide-react";
import { useGetPromotionList, useDeletePromotion } from "@/queries/promotion";
import { toast } from "sonner";
import { PromotionModal } from "@/components/promotions/promotion-modal";
import { ConfirmationDialog } from "@/components/categories/confirmation-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  IPromotionCondition,
  IPromotionListQuery,
} from "@/lib/api/promotion";
import { CreateCouponModal } from "@/components/promotions/create-coupon-modal";
import { useGetBranchList } from "@/queries/branches";
import { useGroupsQuery } from "@/queries/group";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { NumberInput } from "@/components/ui/number-input";

export default function PromotionsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedPromotion, setSelectedPromotion] = useState<any>(null);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [promotionToDelete, setPromotionToDelete] = useState<any>(null);
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCreateCouponModalOpen, setIsCreateCouponModalOpen] = useState(false);
  const [selectedPromotionForCoupon, setSelectedPromotionForCoupon] = useState<
    number | null
  >(null);

  const [searchParams, setSearchParams] = useState<
    Partial<IPromotionListQuery>
  >({});

  const { data: promotionsResponse } = useGetPromotionList(searchParams);
  const promotionsData =
    promotionsResponse?.pages.flatMap((page) => page.items) || [];

  const {
    data: branchesData,
    fetchNextPage: fetchNextBranches,
    hasNextPage: hasNextBranches,
    isFetchingNextPage: isFetchingBranches,
  } = useGetBranchList({ page_size: 50 });
  const branches = branchesData?.pages.flatMap((page) => page.items) || [];

  const {
    data: customerGroupsData,
    fetchNextPage: fetchNextGroups,
    hasNextPage: hasNextGroups,
    isFetchingNextPage: isFetchingGroups,
  } = useGroupsQuery({ page_size: 50 });
  const customerGroups =
    customerGroupsData?.pages.flatMap((page) => page.items) || [];

  const { mutate: deletePromotion } = useDeletePromotion();

  const branchNameById = React.useMemo(() => {
    return new Map(branches.map((branch) => [branch.id, branch.branch_name]));
  }, [branches]);

  const customerGroupNameById = React.useMemo(() => {
    return new Map(customerGroups.map((group) => [group.id, group.name]));
  }, [customerGroups]);

  useEffect(() => {
    if (hasNextBranches && !isFetchingBranches) {
      fetchNextBranches();
    }
  }, [hasNextBranches, isFetchingBranches, fetchNextBranches]);

  useEffect(() => {
    if (hasNextGroups && !isFetchingGroups) {
      fetchNextGroups();
    }
  }, [hasNextGroups, isFetchingGroups, fetchNextGroups]);

  const branchOptions = [
    { value: "all", label: "Tất cả chi nhánh" },
    ...branches.map((branch) => ({
      value: branch.id.toString(),
      label: branch.branch_name,
    })),
  ];

  const customerGroupOptions = [
    { value: "all", label: "Tất cả nhóm KH" },
    ...customerGroups.map((group) => ({
      value: group.id.toString(),
      label: group.name,
    })),
  ];

  const handleCreatePromotion = () => {
    setSelectedPromotion(null);
    setModalMode("create");
    setIsModalOpen(true);
  };

  const handleEditPromotion = (promotion: any) => {
    setSelectedPromotion(promotion);
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const handleOpenCreateCoupon = (promotion: any) => {
    setSelectedPromotionForCoupon(promotion.id);
    setIsCreateCouponModalOpen(true);
  };

  const handleDeletePromotion = (promotion: any) => {
    setPromotionToDelete(promotion);
    setIsConfirmDialogOpen(true);
  };

  const confirmDeletePromotion = () => {
    if (promotionToDelete) {
      deletePromotion(promotionToDelete.id, {
        onSuccess: () => {
          toast.success("Xóa chương trình khuyến mại thành công");
          setIsConfirmDialogOpen(false);
          setPromotionToDelete(null);
        },
        onError: () => {
          toast.error("Xóa chương trình khuyến mại thất bại");
        },
      });
    }
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setSearchParams({
      ...searchParams,
      text_search: term,
    });
  };

  const toggleRowExpansion = (id: number) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  return (
    <>
      <div className="flex-shrink-0 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100 px-3 sm:px-6 py-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
          {/* Left: Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
              <Tag className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
                Chương trình khuyến mại
              </h1>
            </div>
          </div>

          {/* Right: Filters and Button */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
            {/* Search */}
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Tìm kiếm..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10 h-10 bg-white border-gray-200 focus:border-blue-400 focus:ring-1 focus:ring-blue-400 shadow-sm"
              />
            </div>

            {/* Status Filter */}
            <Select
              onValueChange={(value) =>
                setSearchParams((prev) => ({
                  ...prev,
                  is_active: value === "all" ? undefined : value === "active",
                }))
              }
            >
              <SelectTrigger className="h-10 bg-white border-gray-200 focus:border-blue-400 focus:ring-1 focus:ring-blue-400 w-full sm:w-32 shadow-sm">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="active">Kích hoạt</SelectItem>
                <SelectItem value="inactive">Tạm dừng</SelectItem>
              </SelectContent>
            </Select>

            <SearchableSelect
              options={branchOptions}
              value={searchParams.branch_id?.toString() || "all"}
              onValueChange={(value) =>
                setSearchParams((prev) => ({
                  ...prev,
                  branch_id: value === "all" ? undefined : Number(value),
                }))
              }
              placeholder="Chi nhánh"
              searchPlaceholder="Tìm chi nhánh..."
              emptyMessage="Không tìm thấy chi nhánh"
              className="w-full sm:w-40"
            />

            <SearchableSelect
              options={customerGroupOptions}
              value={searchParams.customer_group_id?.toString() || "all"}
              onValueChange={(value) =>
                setSearchParams((prev) => ({
                  ...prev,
                  customer_group_id:
                    value === "all" ? undefined : Number(value),
                }))
              }
              placeholder="Nhóm KH"
              searchPlaceholder="Tìm nhóm KH..."
              emptyMessage="Không tìm thấy nhóm KH"
              className="w-full sm:w-40"
            />

            {/* Add Button */}
            <Button
              onClick={handleCreatePromotion}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 h-10 px-4 whitespace-nowrap shadow-sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Thêm mới
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-gray-50">
        <div className="flex-1 overflow-auto p-2 sm:p-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead className="bg-gradient-to-r from-gray-50 to-slate-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left p-3 text-sm font-semibold text-gray-700 w-8"></th>
                    <th className="text-left p-3 text-sm font-semibold text-gray-700">
                      <div className="flex items-center space-x-2">
                        <Tag className="w-4 h-4 text-blue-500" />
                        <span>Mã CT</span>
                      </div>
                    </th>
                    <th className="text-left p-3 text-sm font-semibold text-gray-700">
                      Tên chương trình
                    </th>
                    <th className="text-left p-3 text-sm font-semibold text-gray-700">
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4 text-purple-500" />
                        <span>Nhóm KH</span>
                      </div>
                    </th>
                    <th className="text-left p-3 text-sm font-semibold text-gray-700">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-emerald-500" />
                        <span>Từ ngày</span>
                      </div>
                    </th>
                    <th className="text-left p-3 text-sm font-semibold text-gray-700">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-emerald-500" />
                        <span>Đến ngày</span>
                      </div>
                    </th>
                    <th className="text-left p-3 text-sm font-semibold text-gray-700">
                      <div className="flex items-center space-x-2">
                        <Building2 className="w-4 h-4 text-amber-500" />
                        <span>Chi nhánh</span>
                      </div>
                    </th>
                    <th className="text-left p-3 text-sm font-semibold text-gray-700">
                      Ghi chú
                    </th>
                    <th className="text-left p-3 text-sm font-semibold text-gray-700">
                      Trạng thái
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {promotionsData?.length === 0 ? (
                    <tr key={"empty"}>
                      <td colSpan={9} className="text-center py-12">
                        <div className="flex flex-col items-center space-y-3">
                          <div className="w-16 h-16 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl flex items-center justify-center">
                            <Tag className="w-8 h-8 text-blue-400" />
                          </div>
                          <div>
                            <p className="text-gray-900 font-medium text-base">
                              Không tìm thấy chương trình khuyến mại
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                              Hãy tạo chương trình khuyến mại đầu tiên
                            </p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    promotionsData?.map((promotion, index) => (
                      <React.Fragment key={promotion.id ?? index}>
                        <tr
                          className="border-b border-gray-50 hover:bg-blue-50/30 transition-colors cursor-pointer"
                          onClick={() => toggleRowExpansion(promotion.id)}
                        >
                          <td className="p-3">
                            <button
                              onClick={() => toggleRowExpansion(promotion.id)}
                              className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded p-1 transition-colors"
                            >
                              {expandedRow === promotion.id ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          </td>
                          <td className="p-3">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-gradient-to-r from-slate-100 to-gray-100 text-gray-700 text-xs font-medium">
                              #{promotion.code}
                            </span>
                          </td>
                          <td className="p-3">
                            <div
                              className="font-medium text-gray-900 hover:text-blue-600 text-sm"
                              onClick={() => toggleRowExpansion(promotion.id)}
                            >
                              {promotion.name}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 text-xs font-medium border border-purple-100">
                              {promotion.apply_all_customers
                                ? "Tất cả"
                                : customerGroupNameById.get(
                                    promotion.customer_id,
                                  ) || `ID: ${promotion.customer_id}`}
                            </span>
                          </td>
                          <td className="p-3 text-sm text-gray-600">
                            {new Date(promotion.start_at).toLocaleDateString(
                              "vi-VN",
                            )}
                          </td>
                          <td className="p-3 text-sm text-gray-600">
                            {new Date(promotion.end_at).toLocaleDateString(
                              "vi-VN",
                            )}
                          </td>
                          <td className="p-3">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 text-xs font-medium border border-amber-100">
                              {promotion.apply_all_branches
                                ? "Tất cả"
                                : branchNameById.get(promotion.branch_id) ||
                                  `ID: ${promotion.branch_id}`}
                            </span>
                          </td>
                          <td className="p-3 text-sm text-gray-600">
                            {promotion.note}
                          </td>
                          <td className="p-3">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                                promotion.is_active
                                  ? "bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 border-emerald-200"
                                  : "bg-gray-50 text-gray-600 border-gray-200"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                                  promotion.is_active
                                    ? "bg-emerald-500"
                                    : "bg-gray-400"
                                }`}
                              />
                              {promotion.is_active ? "Kích hoạt" : "Tạm dừng"}
                            </span>
                          </td>
                        </tr>
                        {expandedRow === promotion.id && (
                          <tr>
                            <td colSpan={9} className="p-0">
                              <PromotionDetailPanel
                                promotion={promotion}
                                onEdit={handleEditPromotion}
                                onDelete={handleDeletePromotion}
                                onCreateCoupon={handleOpenCreateCoupon}
                              />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <PromotionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        mode={modalMode}
        promotion={selectedPromotion}
        branches={branches}
        customerGroups={customerGroups}
      />

      <ConfirmationDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={confirmDeletePromotion}
        title="Xác nhận xóa"
        message={`Bạn có chắc chắn muốn xóa chương trình "${promotionToDelete?.name}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
      />

      <CreateCouponModal
        isOpen={isCreateCouponModalOpen}
        onClose={() => {
          setIsCreateCouponModalOpen(false);
          setSelectedPromotionForCoupon(null);
        }}
        promotionProgramId={selectedPromotionForCoupon || 0}
      />
    </>
  );
}

function PromotionDetailPanel({
  promotion,
  onEdit,
  onDelete,
  onCreateCoupon,
}: {
  promotion: any;
  onEdit: (promotion: any) => void;
  onDelete: (promotion: any) => void;
  onCreateCoupon: (promotion: any) => void;
}) {
  const [activeTab, setActiveTab] = useState<
    "info" | "conditions" | "vouchers" | "history"
  >("info");

  const promotionCoupons = React.useMemo(() => {
    return promotion?.coupon_infos || [];
  }, [promotion]);

  const getStatusText = (status: number) => {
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
    <div className="bg-gradient-to-br from-gray-50 to-slate-50 p-4 border-t border-gray-100">
      <div className="flex space-x-1 border-b border-gray-200 mb-4 overflow-x-auto">
        <button
          onClick={() => setActiveTab("info")}
          className={`pb-3 px-4 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${
            activeTab === "info"
              ? "text-blue-600 border-blue-600"
              : "text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          Thông tin
        </button>
        <button
          onClick={() => setActiveTab("conditions")}
          className={`pb-3 px-4 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${
            activeTab === "conditions"
              ? "text-blue-600 border-blue-600"
              : "text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          Điều kiện
        </button>
        <button
          onClick={() => setActiveTab("vouchers")}
          className={`pb-3 px-4 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${
            activeTab === "vouchers"
              ? "text-blue-600 border-blue-600"
              : "text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          Voucher
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`pb-3 px-4 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${
            activeTab === "history"
              ? "text-blue-600 border-blue-600"
              : "text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          Lịch sử
        </button>
      </div>

      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm border border-gray-100">
        {activeTab === "info" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-2">
            <div className="space-y-0.5">
              <div className="flex justify-between items-start py-2.5 border-b border-gray-100 hover:bg-blue-50/30 transition-colors px-2 -mx-2 rounded">
                <span className="text-sm text-gray-600 font-medium">
                  Mã chương trình:
                </span>
                <span className="text-sm text-gray-900 font-semibold">#</span>
              </div>

              <div className="flex justify-between items-start py-2.5 border-b border-gray-100 hover:bg-blue-50/30 transition-colors px-2 -mx-2 rounded">
                <span className="text-sm text-gray-600 font-medium">
                  Thời gian:
                </span>
                <span className="text-sm text-gray-900 text-right max-w-[60%]">
                  {promotion.start_at
                    ? `${new Date(promotion.start_at).toLocaleString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })} - ${new Date(promotion.end_at).toLocaleString(
                        "vi-VN",
                        {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}`
                    : "-"}
                </span>
              </div>

              <div className="flex justify-between items-start py-2.5 border-b border-gray-100 hover:bg-blue-50/30 transition-colors px-2 -mx-2 rounded">
                <span className="text-sm text-gray-600 font-medium">
                  Theo tháng:
                </span>
                <span className="text-sm text-gray-900">
                  {promotion.by_month || "-"}
                </span>
              </div>

              <div className="flex justify-between items-start py-2.5 border-b border-gray-100 hover:bg-blue-50/30 transition-colors px-2 -mx-2 rounded">
                <span className="text-sm text-gray-600 font-medium">
                  Theo ngày:
                </span>
                <span className="text-sm text-gray-900">
                  {promotion.by_day || "-"}
                </span>
              </div>

              <div className="flex justify-between items-start py-2.5 border-b border-gray-100 hover:bg-blue-50/30 transition-colors px-2 -mx-2 rounded">
                <span className="text-sm text-gray-600 font-medium">
                  Theo thứ:
                </span>
                <span className="text-sm text-gray-900">
                  {promotion.by_weekday || "-"}
                </span>
              </div>

              <div className="flex justify-between items-start py-2.5 hover:bg-blue-50/30 transition-colors px-2 -mx-2 rounded">
                <span className="text-sm text-gray-600 font-medium">
                  Không áp dụng:
                </span>
                <span className="text-sm text-gray-900">
                  {promotion.not_applicable || "-"}
                </span>
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="flex justify-between items-start py-2.5 border-b border-gray-100 hover:bg-blue-50/30 transition-colors px-2 -mx-2 rounded">
                <span className="text-sm text-gray-600 font-medium">
                  Tên chương trình:
                </span>
                <span className="text-sm text-gray-900 font-semibold text-right max-w-[60%]">
                  {promotion.name || "-"}
                </span>
              </div>

              <div className="flex justify-between items-start py-2.5 border-b border-gray-100 hover:bg-blue-50/30 transition-colors px-2 -mx-2 rounded">
                <span className="text-sm text-gray-600 font-medium">
                  Trạng thái:
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                    promotion.is_active
                      ? "bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 border-emerald-200"
                      : "bg-gray-50 text-gray-600 border-gray-200"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                      promotion.is_active ? "bg-emerald-500" : "bg-gray-400"
                    }`}
                  />
                  {promotion.is_active ? "Kích hoạt" : "Tạm dừng"}
                </span>
              </div>

              <div className="flex justify-between items-start py-2.5 hover:bg-blue-50/30 transition-colors px-2 -mx-2 rounded">
                <span className="text-sm text-gray-600 font-medium">
                  Ghi chú:
                </span>
                <span className="text-sm text-gray-900 text-right max-w-[60%]">
                  {promotion.note || "-"}
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === "conditions" && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-100 p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                Điều kiện
              </h3>

              <div className="space-y-3">
                {promotion.promotion_conditions &&
                promotion.promotion_conditions.length > 0 ? (
                  promotion.promotion_conditions.map(
                    (condition: IPromotionCondition, index: number) => (
                      <div
                        key={index}
                        className="flex items-center gap-4 bg-white p-4 rounded-lg border border-blue-100 shadow-sm"
                      >
                        <div className="flex-1 grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-gray-500 font-medium mb-1 block">
                              Từ
                            </label>
                            <NumberInput
                              value={condition.from_price}
                              disabled
                              isMoney={condition.type === 0}
                            />
                          </div>
                          <div>
                            <label className="text-xs text-gray-500 font-medium mb-1 block">
                              Giảm giá
                            </label>
                            <div className="flex gap-2">
                              <NumberInput
                                value={condition.value}
                                disabled
                                isMoney={condition.type === 0}
                              />

                              <div className="flex shrink-0 rounded-md border border-slate-200 overflow-hidden">
                                <button
                                  type="button"
                                  className={`px-3 py-2.5 text-sm font-medium transition-colors ${
                                    condition.type === 1
                                      ? "bg-blue-500 text-white"
                                      : "bg-white text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  <Percent className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  className={`px-3 py-2.5 text-sm font-medium transition-colors border-l border-slate-200 ${
                                    condition.type === 0
                                      ? "bg-green-500 text-white"
                                      : "bg-white text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  <DollarSign className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ),
                  )
                ) : (
                  <div className="text-center py-8 bg-white rounded-lg border border-dashed border-gray-200">
                    <p className="text-gray-500 text-sm">
                      Chưa có điều kiện khuyến mại nào
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "vouchers" && (
          <div>
            <div className="flex justify-end mb-4">
              <Button
                onClick={() => onCreateCoupon(promotion)}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 h-10 px-4 shadow-sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                Tạo Coupon
              </Button>
            </div>

            {promotionCoupons.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Tag className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-700 font-medium text-base">
                  Chưa có mã voucher nào được tạo
                </p>
                <p className="text-gray-500 text-sm mt-1">
                  Danh sách voucher sẽ được hiển thị tại đây
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px]">
                  <thead className="bg-gradient-to-r from-gray-50 to-slate-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left p-3 text-xs font-semibold text-gray-700">
                        Mã Coupon
                      </th>
                      <th className="text-left p-3 text-xs font-semibold text-gray-700">
                        Trạng thái
                      </th>
                      <th className="text-left p-3 text-xs font-semibold text-gray-700">
                        Giá bán
                      </th>
                      <th className="text-left p-3 text-xs font-semibold text-gray-700">
                        Ngày phát hành
                      </th>
                      <th className="text-left p-3 text-xs font-semibold text-gray-700">
                        Ngày hết hạn
                      </th>
                      <th className="text-left p-3 text-xs font-semibold text-gray-700">
                        Ngày sử dụng
                      </th>
                      <th className="text-left p-3 text-xs font-semibold text-gray-700">
                        Mã đơn hàng
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {promotionCoupons.map((coupon) => (
                      <tr
                        key={coupon.id}
                        className="border-b border-gray-50 hover:bg-blue-50/30 transition-colors"
                      >
                        <td className="p-3">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-gradient-to-r from-slate-100 to-gray-100 text-gray-700 text-xs font-medium">
                            {coupon.code}
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                              coupon.status === 2
                                ? "bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 border-emerald-200"
                                : "bg-gray-50 text-gray-600 border-gray-200"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                                coupon.status === 2
                                  ? "bg-emerald-500"
                                  : "bg-gray-400"
                              }`}
                            />
                            {getStatusText(coupon.status)}
                          </span>
                        </td>
                        <td className="p-3 text-sm text-gray-600">
                          {coupon.sold_price
                            ? coupon.sold_price.toLocaleString("vi-VN") + " ₫"
                            : "-"}
                        </td>
                        <td className="p-3 text-sm text-gray-600">
                          {new Date(coupon.issued_at).toLocaleDateString(
                            "vi-VN",
                          )}
                        </td>
                        <td className="p-3 text-sm text-gray-600">
                          {new Date(coupon.expire_at).toLocaleDateString(
                            "vi-VN",
                          )}
                        </td>
                        <td className="p-3 text-sm text-gray-600">
                          {coupon.used_at
                            ? new Date(coupon.used_at).toLocaleDateString(
                                "vi-VN",
                              )
                            : "-"}
                        </td>
                        <td className="p-3 text-sm text-gray-600">
                          {coupon.order_id ? `#${coupon.order_id}` : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "history" && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-700 font-medium text-base">
              Chưa có lịch sử khuyến mại
            </p>
            <p className="text-gray-500 text-sm mt-1">
              Lịch sử sử dụng sẽ được hiển thị tại đây
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-3 mt-4">
        <Button
          onClick={() => onEdit(promotion)}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 px-6 py-2 w-full sm:w-auto shadow-sm"
        >
          Cập nhật
        </Button>
        <Button
          onClick={() => onDelete(promotion)}
          className="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 px-6 py-2 w-full sm:w-auto"
        >
          Xóa
        </Button>
      </div>
    </div>
  );
}
