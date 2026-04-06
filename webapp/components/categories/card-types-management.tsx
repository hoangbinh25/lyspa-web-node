"use client";

import type React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import type {
  IQueryVoucher,
  IVoucherItem,
  IVoucherType,
} from "@/lib/api/voucher";
import {
  CardType,
  formatVoucherDuration,
  getVoucherInitialUses,
} from "@/lib/types/voucher";
import { queryClient } from "@/queries";
import {
  useDeleteVoucher,
  useGetVouchers,
  useGetVoucherType,
} from "@/queries/voucher";
import {
  CheckCircleIcon,
  Eye,
  FileText,
  Plus,
  Upload,
  XCircleIcon,
  Info,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import CreateServiceCardModal from "../modals/create-service-card-modal";
import { ConfirmationDialog } from "./confirmation-dialog";
import { validateColor } from "@/lib/utils/color";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { CardDetailModal } from "../modals/card-detail-modal";

interface CardTypesManagementProps {
  onClose?: () => void;
}

export function CardTypesManagement({ onClose }: CardTypesManagementProps) {
  const [activeTab, setActiveTab] = useState(-1);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedCardType, setSelectedCardType] = useState<IVoucherItem | null>(
    null
  );
  const [recallConfirmation, setRecallConfirmation] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState<Partial<IQueryVoucher>>({});

  const {
    data: vouchers,
    isLoading,
    fetchNextPage,
    isFetching,
    hasNextPage,
  } = useGetVouchers(searchQuery);
  const flatCardTypes = vouchers?.pages.flatMap((page) => page.items);
  const { data: voucherType } = useGetVoucherType();

  const totalAll = useMemo(
    () =>
      voucherType
        ? voucherType?.items?.reduce(
          (sum: number, item: IVoucherType) =>
            sum + (item.number_of_voucher || 0),
          0
        )
        : 0,
    [voucherType]
  );

  const { mutate: deleteVoucher, isPending } = useDeleteVoucher();

  const tabs = useMemo(() => {
    const tabs: IVoucherType[] = [
      {
        value: -1,
        name: "Tất cả",
        number_of_voucher: totalAll,
      },
    ];
    voucherType?.items?.map((item: IVoucherType) => {
      tabs.push({
        value: item.value,
        name: item.name,
        number_of_voucher: item.number_of_voucher,
      });
    });

    return tabs;
  }, [voucherType, totalAll]);

  const handleExportExcel = () => {
    console.log(" Exporting card types to Excel...");
  };

  const handleImportExcel = () => {
    console.log(" Importing card types from Excel...");
  };

  const handleCreateServiceCard = () => {
    console.log(" Creating new service card...");
    setIsCreateModalOpen(true);
  };

  const handleViewCustomerList = () => {
    console.log(" Viewing customer list...");
    if (onClose) onClose();
  };

  const handleViewDetails = (card: IVoucherItem) => {
    setSelectedCardType(card);
    setIsDetailModalOpen(true);
  };

  const handleEditCard = (card: IVoucherItem) => {
    setSelectedCardType(card);
    setIsCreateModalOpen(true);
  };

  const handleDeleteCard = (card: IVoucherItem) => {
    setSelectedCardType(card);
    setDeleteConfirmation(true);
  };

  const debounceFetchNextPage = useDebounce(() => {
    if (hasNextPage && !isFetching) {
      fetchNextPage();
    }
  }, 300);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const scrollBottom = scrollHeight - scrollTop;

    const OFFSET = 200;
    if (scrollBottom <= clientHeight + OFFSET) {
      debounceFetchNextPage();
    }
  };

  const getCardValue = (card: IVoucherItem) => {
    if (
      card.type === CardType.ByAmount &&
      typeof card.amount === "number" &&
      !Number.isNaN(card.amount)
    ) {
      return card.amount;
    }

    return card.price;
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-[#e8f4fd] to-[#f8fafc]">
      {/* Header */}
      <div className="border-b border-white/20 bg-white/80 px-4 py-2 backdrop-blur-sm md:px-6 md:py-3">
        <div className="mb-2.5 flex flex-col gap-2 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#323130] md:text-2xl">
              Các loại thẻ
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              Quản lý danh sách thẻ, quyền lợi và số khách đang sử dụng.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 xl:justify-end">
            <Button
              size="sm"
              className="h-9 rounded-lg bg-gradient-to-r from-[#10b981] to-[#059669] px-3 text-sm font-medium text-white shadow-sm hover:from-[#059669] hover:to-[#047857]"
              onClick={handleExportExcel}
            >
              <FileText className="mr-1.5 h-4 w-4" />
              Xuất Excel
            </Button>
            <Button
              size="sm"
              className="h-9 rounded-lg bg-gradient-to-r from-[#10b981] to-[#059669] px-3 text-sm font-medium text-white shadow-sm hover:from-[#059669] hover:to-[#047857]"
              onClick={handleImportExcel}
            >
              <Upload className="mr-1.5 h-4 w-4" />
              Nhập từ Excel
            </Button>
            <Button
              size="sm"
              className="h-9 rounded-lg bg-gradient-to-r from-[#10b981] to-[#059669] px-3 text-sm font-medium text-white shadow-sm hover:from-[#059669] hover:to-[#047857]"
              onClick={handleCreateServiceCard}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Tạo thẻ dịch vụ
            </Button>
            <Button
              size="sm"
              className="h-9 rounded-lg bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] px-3 text-sm font-medium text-white shadow-sm hover:from-[#3f7bc0] hover:to-[#2563eb]"
              onClick={handleViewCustomerList}
            >
              <Eye className="mr-1.5 h-4 w-4" />
              Danh sách khách hàng dùng thẻ
            </Button>
          </div>
        </div>

        {/* Search Section */}
        <div className="flex flex-col gap-2 xl:flex-row xl:items-end">
          <div className="min-w-0 flex-1 xl:max-w-3xl">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Tìm kiếm
            </label>
            <Input
              placeholder="Tìm mã thẻ, tên thẻ"
              onChange={(e) =>
                setSearchQuery((prev) => ({
                  ...prev,
                  text_search: e.target.value,
                }))
              }
              className="h-9 bg-white border-gray-200 text-sm focus:border-[#4a90e2] focus:ring-[#4a90e2]"
            />
          </div>
          {/* Tabs */}
          <div className="flex flex-wrap gap-2 xl:justify-end">
            {tabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => {
                  setActiveTab(tab.value);
                  setSearchQuery((prev) => ({
                    ...prev,
                    type: tab.value < 0 ? undefined : tab.value,
                  }));
                }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${activeTab === tab.value
                  ? "bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
              >
                {tab.name} ({tab.number_of_voucher})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Card Types Table */}
      <div className="flex-1 overflow-auto p-2 md:p-3" onScroll={handleScroll}>
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-[1120px] w-full table-auto">
              <thead className="sticky top-0 z-20 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  <th className="w-[52px] px-2 py-1.5 text-center text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300"
                    />
                  </th>
                  <th className="min-w-[110px] px-2 py-1.5 text-left text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    Mã Dịch vụ
                  </th>
                  <th className="min-w-[180px] px-2 py-1.5 text-left text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    Tên thẻ
                  </th>
                  <th className="min-w-[110px] px-2 py-1.5 text-left text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    Loại thẻ
                  </th>
                  <th className="min-w-[110px] px-2 py-1.5 text-left text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    Trạng thái
                  </th>
                  <th className="min-w-[140px] px-2 py-1.5 text-right text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    Giá bán thẻ
                  </th>
                  <th className="min-w-[140px] px-2 py-1.5 text-right text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    Giá trị thẻ
                  </th>
                  <th className="min-w-[96px] px-2 py-1.5 text-center text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    Tổng số lần sử dụng
                  </th>
                  {/* <th className="text-center px-3 py-2 text-sm font-semibold text-gray-700 min-w-[100px]">
                    Tài khoản thẻ
                  </th> */}
                  <th className="min-w-[92px] px-2 py-1.5 text-center text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    Thời hạn thẻ
                  </th>
                  <th className="min-w-[160px] px-2 py-1.5 text-left text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    Mô tả chức năng thẻ
                  </th>
                  <th className="min-w-[112px] px-2 py-1.5 text-center text-sm font-semibold text-gray-700 md:px-3 md:py-2">
                    SL Khách hàng sử dụng thẻ
                  </th>
                  <th className="sticky right-0 z-30 min-w-[220px] bg-gradient-to-r from-gray-50 to-gray-100 px-2 py-1.5 text-center text-sm font-semibold text-gray-700 shadow-[-12px_0_18px_-18px_rgba(15,23,42,0.6)] md:px-3 md:py-2">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody>
                {flatCardTypes?.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="text-center py-12 text-gray-500"
                    >
                      Không có kết quả nào
                    </td>
                  </tr>
                ) : (
                  flatCardTypes?.map((card: IVoucherItem, index: number) => (
                    <tr
                      key={card.id}
                      className={`border-b border-gray-100 hover:bg-blue-50 cursor-pointer transition-colors ${index % 2 === 0 ? "bg-white" : "bg-gray-50/30"
                        }`}
                    >
                      <td className="px-2 py-1.5 text-center md:px-3 md:py-2">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300"
                        />
                      </td>

                      <td className="px-2 py-1.5 md:px-3 md:py-2">
                        <div className="flex items-center space-x-2">
                          <div
                            className="h-4 w-4 rounded"
                            style={{
                              backgroundColor: validateColor(card.color_hex),
                            }}
                          />
                          <span className="font-mono text-sm font-semibold text-gray-800">
                            {card.id}
                          </span>
                        </div>
                      </td>

                      <td className="px-2 py-1.5 md:px-3 md:py-2">
                        <div className="flex max-w-[220px] flex-col space-y-1">
                          <span className="break-words text-sm font-semibold leading-tight text-gray-800">
                            {card.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-2 py-1 md:px-3 md:py-2">
                        <div className="flex flex-col space-y-1">
                          <span className="inline-flex py-1 px-2 w-[90px] items-center justify-center rounded-full border border-green-200 bg-green-100 text-[10px] font-medium text-green-700">
                            {card.type === CardType.ByUsageCount
                              ? "Thẻ số lần "
                              : card.type === CardType.ByAmount
                                ? "Thẻ tiền"
                                : "Thẻ combo"}
                          </span>
                        </div>
                      </td>

                      <td className="px-2 py-1.5 text-sm text-gray-700 md:px-3 md:py-2">
                        <span className="inline-flex py-1 px-2.5 items-center justify-center rounded-full border border-green-200 bg-green-100 text-[10px] font-medium text-green-700">
                          Hoạt động
                        </span>
                        {/* {card.status === "active" ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-200 w-fit">
                            Hoạt động
                          </span>
                        ) : card.status === "recalled" ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700 border border-red-200 w-fit">
                            Đã thu hồi
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700 border border-yellow-200 w-fit">
                            Đã hủy
                          </span>
                        )} */}
                      </td>

                      <td className="px-2 py-1.5 text-right md:px-3 md:py-2">
                        <div className="flex flex-col items-end">
                          <span className="whitespace-nowrap text-sm font-bold text-[#4a90e2]">
                            {formatCurrencyVND(card.price)}
                          </span>
                        </div>
                      </td>

                      <td className="px-2 py-1.5 text-right md:px-3 md:py-2">
                        <div className="flex flex-col items-end">
                          <span className="whitespace-nowrap text-sm font-semibold text-gray-800">
                            {formatCurrencyVND(getCardValue(card))}
                          </span>
                        </div>
                      </td>

                      <td className="px-2 py-1.5 text-center md:px-3 md:py-2">
                        <span className="font-semibold text-gray-800">
                          {card.type === CardType.ByUsageCount
                            ? getVoucherInitialUses(card)
                            : "-"}
                        </span>
                      </td>

                      <td className="px-2 py-1.5 text-center md:px-3 md:py-2">
                        <span className="whitespace-nowrap text-sm text-gray-600">
                          {formatVoucherDuration(card.months, card.days)}
                        </span>
                      </td>

                      <td className="px-2 py-1.5 align-top text-left md:px-3 md:py-2">
                        <span
                          className="block max-w-[180px] truncate text-sm leading-5 text-gray-600"
                          title={card.description || ""}
                        >
                          {card.description}
                        </span>
                      </td>

                      <td className="px-2 py-1.5 text-center md:px-3 md:py-2">
                        <span className="text-sm text-gray-600">
                          {card.number_of_customer_used || 0}
                        </span>
                      </td>

                      <td
                        className={`sticky right-0 px-2 py-1.5 md:px-3 md:py-2 ${index % 2 === 0 ? "bg-white" : "bg-gray-50/30"
                          } shadow-[-12px_0_18px_-18px_rgba(15,23,42,0.6)]`}
                      >
                        <div className="flex min-w-[220px] flex-wrap items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            className="h-7 bg-gradient-to-r from-[#6366f1] to-[#4f46e5] px-2 py-1 text-xs text-white hover:from-[#4f46e5] hover:to-[#4338ca]"
                            onClick={() => handleViewDetails(card)}
                          >
                            <Info className="mr-1 h-3 w-3" />
                            Chi tiết
                          </Button>

                          <Button
                            size="sm"
                            className="h-7 bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] px-2 py-1 text-xs text-white hover:from-[#3f7bc0] hover:to-[#2563eb]"
                            onClick={() => handleEditCard(card)}
                          >
                            Sửa
                          </Button>
                          <Button
                            size="sm"
                            className="h-7 bg-gradient-to-r from-[#dc2626] to-[#b91c1c] px-2 py-1 text-xs text-white hover:from-[#b91c1c] hover:to-[#991b1b]"
                            onClick={() => handleDeleteCard(card)}
                          >
                            Xóa
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create/Edit Card Modal */}
      {isCreateModalOpen && (
        <CreateServiceCardModal
          isOpen={isCreateModalOpen}
          onClose={() => {
            setIsCreateModalOpen(false);
            setSelectedCardType(null);
          }}
          cardData={selectedCardType}
          id={selectedCardType?.id}
        />
      )}

      {isDetailModalOpen && selectedCardType && (
        <CardDetailModal
          isOpen={isDetailModalOpen}
          onClose={() => {
            setIsDetailModalOpen(false);
            setSelectedCardType(null);
          }}
          card={selectedCardType}
        />
      )}

      <ConfirmationDialog
        isOpen={deleteConfirmation}
        onClose={() => setDeleteConfirmation(false)}
        onConfirm={() => {
          deleteVoucher(selectedCardType?.id || 0, {
            onSuccess: () => {
              queryClient.invalidateQueries({
                queryKey: ["vouchers", searchQuery],
              });
              toast(`Xóa thẻ ${selectedCardType?.name} thành công!`, {
                duration: 2000,
                icon: <CheckCircleIcon className="w-5 h-5" color="#4ade80" />,
                className: "text-md",
              });
              setDeleteConfirmation(false);
            },

            onError: (error) => {
              console.error("Error deleting voucher:", error);
              toast(`Xóa thẻ ${selectedCardType?.name} thất bại!`, {
                duration: 2000,
                icon: <XCircleIcon className="w-5 h-5" color="#dc2626" />,
                className: "text-md",
              });
            },
          });
        }}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa loại thẻ này?"
      />

      <ConfirmationDialog
        isOpen={recallConfirmation}
        onClose={() => setRecallConfirmation(false)}
        onConfirm={() => {
          setRecallConfirmation(false);
        }}
        title="Xác nhận thu hồi"
        message="Bạn có chắc chắn muốn thu hồi loại thẻ này?"
      />
    </div>
  );
}
