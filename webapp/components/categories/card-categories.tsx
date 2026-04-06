"use client";

import type React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import type { IBranchListItem } from "@/lib/api/branch";
import type { IQueryUsedVoucher, IUsedVoucher } from "@/lib/api/voucher";
import {
  CardType,
  VoucherStatus,
  getVoucherInitialBalance,
  getVoucherInitialUses,
  getVoucherRemainingBalance,
  getVoucherUsedUses,
} from "@/lib/types/voucher";
import { useGetBranchList } from "@/queries/branches";
import {
  useGetCustomerVoucherById,
  useGetUsedVouchers,
  useGetVoucherType,
} from "@/queries/voucher";
import {
  Ban,
  CalendarIcon,
  CreditCard,
  Eye,
  FileText,
  List,
  Lock,
  MoreVertical,
  RefreshCw,
  Search,
  Trash,
  Unlock,
  Filter,
  Pencil,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CardIssueModal } from "../modals/card-issue-modal";
import { SingleActionModal } from "../modals/single-action-modal";
import { UsedCardDetailModal } from "../modals/used-card-detail";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { FilterSidebar } from "../ui/filter-sidebar";
import { CardSummary } from "../views/card-summary";
import { CardTypesManagement } from "./card-types-management";
import { ConfirmationDialog } from "./confirmation-dialog";
import { CrudModal } from "./crud-modal";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { useSearchParams } from "next/navigation";

export function CardCategories() {
  const urlSearchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState("");
  const [branch, setBranch] = useState("all");
  const [issueDate, setIssueDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cardType, setCardType] = useState("all");
  const [status, setStatus] = useState("all");
  const [showCardTypesManagement, setShowCardTypesManagement] = useState(false);
  const [showCardIssueModal, setShowCardIssueModal] = useState(false);
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(false);

  const [showUsedCardDetailModal, setShowUsedCardDetailModal] = useState(false);
  const [isEditingCard, setIsEditingCard] = useState(false);

  const [actionModalType, setActionModalType] = useState<
    "extend" | "lock" | "unlock" | "recall" | "delete" | "reissue" | null
  >(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">(
    "create",
  );
  const [selectedCard, setSelectedCard] = useState<IUsedVoucher | null>(null);

  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [cardToDelete, setCardToDelete] = useState<IUsedVoucher | null>(null);

  const [searchQuery, setSearchQuery] = useState<Partial<IQueryUsedVoucher>>(
    {},
  );

  const {
    data: usedVouchers,
    isFetching,
    hasNextPage,
    fetchNextPage,
  } = useGetUsedVouchers(searchQuery, { enabled: true });
  const flattenUsedVouchers =
    usedVouchers?.pages?.flatMap((page) => page.items) || [];

  const deepLinkedCustomerVoucherId = Number(
    urlSearchParams.get("customerVoucherId") || 0,
  );
  const deepLinkedVoucherId = Number(urlSearchParams.get("voucherId") || 0);

  const { data: deepLinkedCard } = useGetCustomerVoucherById(
    deepLinkedCustomerVoucherId,
    {
      enabled: !!deepLinkedCustomerVoucherId,
    },
  );

  const { data: voucherType } = useGetVoucherType();
  const { data: branchData } = useGetBranchList({ page_size: 50 });
  const branches = branchData?.pages?.flatMap((page) => page.items) || [];

  useEffect(() => {
    if (!deepLinkedVoucherId) return;

    setSearchQuery((prev) =>
      prev.voucher_id === deepLinkedVoucherId
        ? prev
        : {
            ...prev,
            voucher_id: deepLinkedVoucherId,
            page_index: 1,
          },
    );
  }, [deepLinkedVoucherId]);

  useEffect(() => {
    if (!deepLinkedCard) return;

    setSelectedCard(deepLinkedCard);
    setShowUsedCardDetailModal(true);
  }, [deepLinkedCard]);

  const cardFields = useMemo(
    () => [
      {
        key: "customer_name",
        label: "Tên khách hàng",
        type: "text" as const,
        required: true,
      },
      {
        key: "phone",
        label: "Số điện thoại",
        type: "text" as const,
        required: true,
      },
      { key: "code", label: "Mã thẻ", type: "text" as const, required: true },
      {
        key: "voucher_name",
        label: "Tên thẻ",
        type: "text" as const,
        required: true,
      },
      {
        key: "type",
        label: "Loại thẻ",
        type: "select" as const,
        required: true,
        options: [
          { value: CardType.ByUsageCount, label: "Thẻ lượt" },
          { value: CardType.ByAmount, label: "Thẻ tiền" },
          { value: CardType.Combo, label: "Thẻ combo" },
        ],
      },
      {
        key: "issued_at",
        label: "Ngày cấp",
        type: "date" as const,
        required: true,
      },
      {
        key: "expire_at",
        label: "Ngày hết hạn",
        type: "date" as const,
        isVisible: !!selectedCard?.expire_at,
      },
      {
        key: "branch_id",
        label: "Chi nhánh",
        type: "select" as const,
        required: true,
        options:
          branches?.map((branch: IBranchListItem) => ({
            value: branch.id,
            label: branch.branch_name,
          })) || [],
      },
      {
        key: "number_uses",
        label: "Tổng lần sử dụng",
        type: "number" as const,
        required: true,
      },
      {
        key: "usage_count",
        label: "Đã sử dụng",
        type: "number" as const,
        required: true,
      },
      {
        key: "remaining_balance",
        label: "Số tiền trong thẻ",
        type: "number" as const,
        isVisible: selectedCard?.type === CardType.ByAmount,
      },
      {
        key: "status",
        label: "Tình trạng",
        type: "select" as const,
        required: true,
        options: [
          { value: VoucherStatus.Inactive, label: "Khóa" },
          { value: VoucherStatus.Active, label: "Sử dụng" },
          { value: VoucherStatus.Completed, label: "Hoàn thành" },
          { value: VoucherStatus.Recall, label: "Thu hồi" },
          { value: VoucherStatus.Remove, label: "Xóa" },
        ],
      },
    ],
    [],
  );

  const handleResetFilters = () => {
    setSearchQuery({});
    setBranch("all");
    setIssueDate("");
    setExpiryDate("");
    setCardType("all");
    setStatus("all");
    setSearchTerm("");
  };

  const handleViewCard = (card: any) => {
    setSelectedCard(card);
    setModalMode("view");
    setIsModalOpen(true);
  };

  const handleDeleteCard = (card: any) => {
    setCardToDelete(card);
    setIsConfirmDialogOpen(true);
  };

  const handleCreateNewCard = () => {
    console.log(" Creating new card...");
    setSelectedCard(null);
    setShowCardIssueModal(true);
  };

  const getCardDisplayValue = (card: IUsedVoucher) => {
    if (card.type === CardType.ByAmount) {
      return getVoucherInitialBalance(card);
    }

    return card.price ?? 0;
  };

  const getCardDisplayRemainingValue = (card: IUsedVoucher) => {
    if (card.type === CardType.ByAmount) {
      return getVoucherRemainingBalance(card);
    }

    return null;
  };

  const handleEditIssuedCard = (card: IUsedVoucher) => {
    setSelectedCard(card);
    setIsEditingCard(true);
    setShowCardIssueModal(true);
  };

  const handleSaveCard = (data: any) => {
    if (modalMode === "create") {
      const newCard = {
        ...data,
        id: 0,
      };
    } else if (modalMode === "edit") {
    }
  };

  const confirmDeleteCard = () => {
    if (cardToDelete) {
      setCardToDelete(null);
    }
  };

  const handleExportExcel = () => {
    console.log(" Exporting to Excel...");
    // Export logic here
  };

  const handleLoadMore = useDebounce(() => {
    if (hasNextPage && !isFetching) {
      fetchNextPage();
    }
  }, 200);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (
      e.currentTarget.scrollHeight - e.currentTarget.scrollTop ===
      e.currentTarget.clientHeight
    ) {
      handleLoadMore();
    }
  };

  // Conditional rendering for card types management
  if (showCardTypesManagement) {
    return (
      <CardTypesManagement onClose={() => setShowCardTypesManagement(false)} />
    );
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-[#e8f4fd] to-[#f8fafc]">
      <div className="bg-white/80 backdrop-blur-sm border-b border-white/20 px-3 py-2 lg:px-4 lg:py-3 flex-shrink-0">
        <div className="flex items-center justify-between mb-2 lg:mb-3">
          <h1 className="text-lg lg:text-xl font-semibold text-[#323130]">
            Danh sách khách hàng dùng thẻ
          </h1>
          <div className="flex space-x-2">
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white hover:from-[#3f7bc0] to-[#2563eb] text-xs lg:text-sm px-2 lg:px-3"
              onClick={handleExportExcel}
            >
              <FileText className="w-3 h-3 lg:w-4 lg:h-4 mr-1 lg:mr-2" />
              <span className="hidden sm:inline">Xuất excel</span>
              <span className="sm:hidden">Excel</span>
            </Button>
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white hover:from-[#3f7bc0] to-[#2563eb] text-xs lg:text-sm px-2 lg:px-3"
              onClick={handleCreateNewCard}
            >
              <CreditCard className="w-3 h-3 lg:w-4 lg:h-4 mr-1 lg:mr-2" />
              <span className="hidden sm:inline">Cấp thẻ mới</span>
              <span className="sm:hidden">Cấp thẻ</span>
            </Button>
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#10b981] to-[#059669] text-white hover:from-[#059669] to-[#047857] text-xs lg:text-sm px-2 lg:px-3"
              onClick={() => setShowCardTypesManagement(true)}
            >
              <List className="w-3 h-3 lg:w-4 lg:h-4 mr-1 lg:mr-2" />
              <span className="hidden sm:inline">Các loại thẻ</span>
              <span className="sm:hidden">Loại thẻ</span>
            </Button>
          </div>
        </div>

        {/* Statistics Cards - Made more compact with responsive grid */}
        <div className="mb-2 lg:mb-3">
          <CardSummary />
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex-1">
            <Input
              placeholder="Tìm mã thẻ, tên thẻ, tên khách hàng, số điện thoại"
              onChange={(e) =>
                setSearchQuery((prev) => ({
                  ...prev,
                  text_search: e.target.value,
                }))
              }
              className="bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2] text-sm h-9"
            />
          </div>

          <Button
            onClick={() => setIsFilterSidebarOpen(true)}
            variant="outline"
            className="border-[#4a90e2] text-[#4a90e2] hover:bg-[#4a90e2] hover:text-white px-4 py-2 text-sm h-9"
          >
            <Filter className="w-4 h-4 mr-2" />
            Bộ lọc
          </Button>
        </div>
      </div>

      {/* Customer Cards Table - Optimized table layout for better space usage */}
      <div className="flex-1 overflow-auto p-2 lg:p-4" onScroll={handleScroll}>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200 sticky top-0">
                <tr>
                  <th className="text-left p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[160px]">
                    Khách hàng
                  </th>
                  <th className="text-left p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[180px]">
                    Tên thẻ
                  </th>
                  <th className="text-left p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[90px]">
                    Loại thẻ
                  </th>
                  <th className="text-left p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[90px]">
                    Ngày cấp
                  </th>
                  <th className="text-left p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[100px]">
                    Hết hạn
                  </th>
                  <th className="text-left p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[90px]">
                    Gần nhất
                  </th>
                  <th className="text-center p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[90px]">
                    Đã sử dụng
                  </th>
                  <th className="text-right p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[120px]">
                    Giá trị thẻ
                  </th>
                  <th className="text-right p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[120px]">
                    Giá trị còn lại
                  </th>
                  <th className="text-center p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[90px]">
                    Tình trạng
                  </th>
                  <th className="text-center p-2 lg:p-3 text-xs font-semibold text-gray-700 min-w-[100px]">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody>
                {flattenUsedVouchers?.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="text-center py-8 lg:py-12 text-gray-500"
                    >
                      <div className="flex flex-col items-center">
                        <CreditCard className="w-8 h-8 lg:w-12 lg:h-12 text-gray-300 mb-2 lg:mb-3" />
                        <span className="text-base lg:text-lg font-medium">
                          Không tìm thấy kết quả nào
                        </span>
                        <span className="text-xs lg:text-sm text-gray-400 mt-1">
                          Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  flattenUsedVouchers?.map((card: IUsedVoucher, index: number) => {
                    const cardValue = getCardDisplayValue(card);
                    const remainingCardValue = getCardDisplayRemainingValue(card);

                    return (
                      <tr
                        key={`customer_${card?.customer_id}_${card?.code}_${index}`}
                        className={`border-b border-gray-100 hover:bg-blue-50 cursor-pointer transition-colors ${index % 2 === 0 ? "bg-white" : "bg-gray-50/30"
                          }`}
                      >
                        <td className="px-2 py-1.5 lg:px-3 lg:py-2">
                          <div className="flex flex-col space-y-1">
                            <button
                              className="font-semibold text-[#4a90e2] text-xs lg:text-sm hover:text-[#3f7bc0] text-left transition-colors"
                              onClick={() => {
                                // TODO: Handle view card
                              }}
                            >
                              {card?.customer_name}
                            </button>
                            <div className="flex items-center text-xs text-gray-500">
                              <span className="mr-1">📞</span>
                              <span className="font-mono text-xs">
                                {card?.phone_number || "Chưa có số điện thoại"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2">
                          <div className="flex flex-col space-y-1 lg:space-y-2">
                            <div className="flex items-center space-x-1 lg:space-x-2">
                              <span className="font-mono text-xs font-semibold text-gray-800">
                                {card?.code}
                              </span>
                              <span>-</span>

                              <span className="text-[#4a90e2] text-xs lg:text-sm font-medium leading-tight">
                                {card?.voucher_name}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2 text-xs text-gray-700 font-medium">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-200">
                            {card?.type === CardType.ByUsageCount
                              ? "Thẻ số lần"
                              : card?.type === CardType.ByAmount
                                ? "Thẻ tiền"
                                : card?.type === CardType.Combo
                                  ? "Thẻ combo"
                                  : "Khác"}
                          </span>
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2 text-xs text-gray-700 font-medium">
                          {new Date(card?.issued_at).toLocaleDateString(
                            "vi-VN",
                          )}
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2 text-xs">
                          {!card?.expire_at ? (
                            <span className="text-green-600 font-medium">
                              (Không giới hạn)
                            </span>
                          ) : (
                            <span className="text-gray-700 font-medium">
                              {new Date(card?.expire_at).toLocaleDateString(
                                "vi-VN",
                              )}
                            </span>
                          )}
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2 text-xs">
                          {!card?.last_used_at ? (
                            <span className="text-green-600 font-medium">
                              Chưa sử dụng
                            </span>
                          ) : (
                            <span className="text-gray-700 font-medium">
                              {new Date(card?.last_used_at).toLocaleDateString(
                                "vi-VN",
                              )}
                            </span>
                          )}
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2 text-center">
                          {card.type !== CardType.ByUsageCount ? (
                            <span className="font-semibold text-xs lg:text-sm text-gray-600">
                              {"-"}
                            </span>
                          ) : (
                            <div className="inline-flex items-center justify-center bg-gray-100 rounded-lg px-2 py-1">
                              <span className="font-bold text-sm lg:text-base text-gray-800">
                                {getVoucherUsedUses(card)}
                              </span>
                              <span className="text-gray-500 mx-1">/</span>
                              <span className="font-semibold text-xs lg:text-sm text-gray-600">
                                {getVoucherInitialUses(card)}
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2 text-right">
                          <span className="font-semibold text-sm lg:text-base text-gray-800">
                            {card != null ? formatCurrencyVND(cardValue) : "-"}
                          </span>
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2 text-right">
                          <div className="flex flex-col items-end">
                            {card?.type === CardType.ByAmount ? (
                              <span
                                className={`font-bold text-sm lg:text-base ${remainingCardValue &&
                                  remainingCardValue > 0
                                  ? "text-[#10b981]"
                                  : "text-[#4a90e2]"
                                  }`}
                              >
                                {formatCurrencyVND(remainingCardValue || 0)}
                              </span>
                            ) : (
                              <span className="font-semibold text-xs lg:text-sm text-gray-600">
                                {"-"}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2 text-center">
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold border ${card?.status === VoucherStatus.Active
                              ? "bg-green-100 text-green-800 border-green-200"
                              : card?.status === VoucherStatus.Completed
                                ? "bg-gray-100 text-gray-700 border-gray-200"
                                : card?.status === VoucherStatus.Recall
                                  ? "bg-yellow-100 text-yellow-700 border-yellow-200"
                                  : card?.status === VoucherStatus.Remove
                                    ? "bg-red-100 text-red-700 border-red-200"
                                    : card?.status === VoucherStatus.Inactive
                                      ? "bg-red-100 text-orange-700 border-orange-200"
                                      : "bg-red-100 text-red-700 border-red-200"
                              }`}
                          >
                            {card?.status === VoucherStatus.Active
                              ? "Sử dụng"
                              : card?.status === VoucherStatus.Completed
                                ? "Hoàn thành"
                                : card?.status === VoucherStatus.Recall
                                  ? "Thu hồi"
                                  : card?.status === VoucherStatus.Remove
                                    ? "Xóa"
                                    : "Khóa"}
                          </span>
                        </td>

                        <td className="px-2 py-1.5 lg:px-3 lg:py-2">
                          <div className="flex items-center justify-center space-x-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 lg:h-8 lg:w-8 p-0 hover:bg-blue-100 hover:text-[#4a90e2]"
                              onClick={() => {
                                setSelectedCard(card);
                                setShowUsedCardDetailModal(true);
                              }}
                              title="Xem chi tiết"
                            >
                              <Eye className="w-3 h-3 lg:w-4 lg:h-4" />
                            </Button>

                            <DropdownMenu
                              onOpenChange={(open) => {
                                if (open) {
                                  setSelectedCard(card);
                                }
                              }}
                            >
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="px-1 h-6 lg:h-8 flex items-center justify-center hover:bg-gray-200 hover:text-gray-600 cursor-pointer"
                                >
                                  <MoreVertical className="w-3 h-3 lg:w-4 lg:h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                className="w-44 shadow-lg border border-gray-200 rounded-md"
                                align="end"
                              >
                                <DropdownMenuItem
                                  onClick={() => {
                                    setActionModalType("extend");
                                  }}
                                  className="cursor-pointer flex items-center space-x-2"
                                >
                                  <CalendarIcon className="w-4 h-4 hover:text-white" />
                                  <span>Gia hạn thẻ</span>
                                </DropdownMenuItem>
                                {card.status === VoucherStatus.Active && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setActionModalType("lock");
                                    }}
                                    className="cursor-pointer flex items-center space-x-2"
                                  >
                                    <Lock className="w-4 h-4 hover:text-white" />
                                    <span>Khóa thẻ</span>
                                  </DropdownMenuItem>
                                )}
                                {card.status === VoucherStatus.Inactive && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setActionModalType("unlock");
                                    }}
                                    className="cursor-pointer flex items-center space-x-2"
                                  >
                                    <Unlock className="w-4 h-4 hover:text-white" />
                                    <span>Mở khóa thẻ</span>
                                  </DropdownMenuItem>
                                )}
                                {card.status !== VoucherStatus.Recall ? (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setActionModalType("recall");
                                    }}
                                    className="cursor-pointer flex items-center space-x-2"
                                  >
                                    <Ban className="w-4 h-4 hover:text-white" />
                                    <span>Thu hồi thẻ</span>
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setActionModalType("reissue");
                                    }}
                                    className="cursor-pointer flex items-center space-x-2"
                                  >
                                    <RefreshCw className="w-4 h-4 hover:text-white" />
                                    <span>Phát hành lại thẻ</span>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() => handleEditIssuedCard(card)}
                                  className="cursor-pointer flex items-center space-x-2"
                                >
                                  <Pencil className="w-4 h-4" />
                                  <span>Cập nhật thẻ</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setActionModalType("delete");
                                  }}
                                  className="cursor-pointer flex items-center space-x-2 text-red-600"
                                >
                                  <Trash className="w-4 h-4 hover:text-white" />
                                  <span>Xóa thẻ</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <FilterSidebar
        isOpen={isFilterSidebarOpen}
        onClose={() => setIsFilterSidebarOpen(false)}
        branch={branch}
        setBranch={setBranch}
        issueDate={issueDate}
        setIssueDate={setIssueDate}
        expiryDate={expiryDate}
        setExpiryDate={setExpiryDate}
        cardType={cardType}
        setCardType={setCardType}
        status={status}
        setStatus={setStatus}
        branches={branches}
        voucherType={voucherType}
        onSearch={() => { }}
        onReset={handleResetFilters}
      />

      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveCard}
        onDelete={
          modalMode === "edit"
            ? () => handleDeleteCard(selectedCard)
            : undefined
        }
        title={
          modalMode === "create"
            ? "Tạo thẻ mới"
            : modalMode === "edit"
              ? "Chỉnh sửa thẻ"
              : "Chi tiết thẻ"
        }
        data={selectedCard}
        fields={cardFields}
        mode={modalMode}
      />

      <ConfirmationDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={confirmDeleteCard}
        title="Xác nhận xóa"
        message={`Bạn có chắc chắn muốn xóa thẻ "${cardToDelete?.type_name}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
      />

      <CardIssueModal
        isOpen={showCardIssueModal}
        onClose={() => {
          setShowCardIssueModal(false);
          setSelectedCard(null);
          setIsEditingCard(false);
        }}
        card={isEditingCard ? selectedCard || undefined : undefined}
      />

      <SingleActionModal
        isOpen={!!actionModalType}
        onClose={() => setActionModalType(null)}
        actionModalType={actionModalType}
        selected={selectedCard}
      />

      {showUsedCardDetailModal && (
        <UsedCardDetailModal
          onClose={() => {
            setShowUsedCardDetailModal(false);
            setSelectedCard(null);
          }}
          customerId={selectedCard?.customer_id}
          voucherId={selectedCard?.voucher_id}
          usedVoucher={selectedCard}
        />
      )}
    </div>
  );
}
