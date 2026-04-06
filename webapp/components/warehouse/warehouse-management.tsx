"use client";

import type React from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DateInputPicker } from "@/components/ui/date-input-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  downloadWarehouseTemplate,
  importWarehouseFromExcel,
} from "@/lib/utils/excel";
import { useExportStockData } from "@/queries/order";
import {
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronRight,
  Download,
  FileDown,
  Filter,
  HelpCircle,
  Package,
  Settings,
  Trash2,
  Upload,
  History,
  Loader2,
} from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { WarehouseHelpModal } from "./warehouse-help-modal";
import { WarehouseSettingsModal } from "./warehouse-settings-modal";
import { WarehouseUpdateModal } from "./warehouse-update-modal";
import { WarehouseHistoryModal } from "./warehouse-history-modal";
import {
  useGetInfiniteListStock,
  useCreateStock,
  useGetStockById,
} from "@/queries/stock";
import type { IStockGetList, IStockCreatePayload } from "@/lib/api/stock";
import type { IBranchDetailDto, IBranchListItem } from "@/lib/api/branch";
import { getDateTime } from "@/lib/utils/time";
import { useGetBranchList } from "@/queries/branches";
import { format } from "date-fns";
import { useSearchParams } from "next/navigation";

export function WarehouseManagement() {
  const urlSearchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("0");
  const [timeFilter, setTimeFilter] = useState("thisMonth");
  const [isMonthExpanded, setIsMonthExpanded] = useState(false);
  const [monthFilter, setMonthFilter] = useState("currentMonth");
  const [customMonth, setCustomMonth] = useState("");
  const [customYear, setCustomYear] = useState("");
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [customDateTo, setCustomDateTo] = useState("");
  const [showExportDate, setShowExportDate] = useState(false);
  const [showFilterSidebar, setShowFilterSidebar] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<IStockGetList | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyProductId, setHistoryProductId] = useState<number | null>(null);
  const [historyProductName, setHistoryProductName] = useState<string | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [searchParams, setSearchParams] = useState({
    branch_id: 0 as number | undefined,
    from_date: undefined as string | undefined,
    to_date: undefined as string | undefined,
    month: undefined as number | undefined,
    year: undefined as number | undefined,
    page_size: 20,
    text_search: "",
  });

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGetInfiniteListStock(searchParams);
  const createMutation = useCreateStock();
  const deepLinkedStockId = Number(urlSearchParams.get("stockId") || 0);
  const { data: deepLinkedStock } = useGetStockById(deepLinkedStockId);

  const { data: branchesData } = useGetBranchList({
    page_size: 50,
  });
  const branches: Array<IBranchListItem | IBranchDetailDto> =
    (branchesData?.pages ?? []).reduce<Array<IBranchListItem | IBranchDetailDto>>(
      (acc, page) => acc.concat(page.items as Array<IBranchListItem | IBranchDetailDto>),
      [],
    );

  useEffect(() => {
    if (!deepLinkedStock) return;

    setSelectedItem(deepLinkedStock);
    setIsUpdateModalOpen(true);
  }, [deepLinkedStock]);

  // const [warehouseData, setWarehouseData] = useState<IStockGetList[]>([])
  const warehouseData = data?.pages.flatMap((page) => page.items) || [];
  const { mutate: exportStock, isPending: isExportingStock } =
    useExportStockData();

  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    if (checked) {
      setSelectedRows(warehouseData.map((item) => item.id));
    } else {
      setSelectedRows([]);
    }
  };

  const handleSelectRow = (id: number, checked: boolean) => {
    if (checked) {
      setSelectedRows([...selectedRows, id]);
    } else {
      setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
      setSelectAll(false);
    }
  };

  const handleExportExcel = () => {
    exportStock(
      {
        branch_id: searchParams.branch_id,
        text_search: searchParams.text_search || undefined,
        from_date: searchParams.from_date,
        to_date: searchParams.to_date,
        month: searchParams.month,
        year: searchParams.year,
      },
      {
        onSuccess: (data) => {
          const url = data.file_url || data.url;
          if (url) {
            window.open(url, "_blank");
            toast.success("Xuất file Excel thành công!");
            return;
          }
          toast.error("Không tìm thấy link file Excel", {
            description: "Vui lòng thử lại sau",
          });
        },
        onError: () => {
          toast.error("Lỗi khi xuất file Excel", {
            description: "Vui lòng thử lại sau",
          });
        },
      },
    );
  };

  const handleImportExcel = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      toast.error("File không hợp lệ", {
        description: "Vui lòng chọn file Excel (.xlsx hoặc .xls)",
      });
      return;
    }

    try {
      const importedData = await importWarehouseFromExcel(file);
      toast.success("Import file Excel thành công!", {
        description: `Đã nhập ${importedData.length} dòng dữ liệu`,
      });
    } catch (error) {
      console.error(" Import error:", error);
      toast.error("Lỗi khi import file Excel", {
        description:
          error instanceof Error
            ? error.message
            : "Vui lòng kiểm tra định dạng file",
      });
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDownloadTemplate = () => {
    try {
      downloadWarehouseTemplate();
      toast.success("Tải template thành công!", {
        description: "File mẫu đã được tải xuống",
      });
    } catch (error) {
      console.error(" Template download error:", error);
      toast.error("Lỗi khi tải template");
    }
  };

  const handleCreateProduct = () => {
    setSelectedItem(null);
    setIsUpdateModalOpen(true);
  };

  const handleUpdateWarehouse = () => {
    setSelectedItem(null);
    setIsUpdateModalOpen(true);
  };

  const handleEditProduct = (item: IStockGetList) => {
    setSelectedItem(item);
    setIsUpdateModalOpen(true);
  };

  const handleViewProductHistory = (
    item: IStockGetList,
    e: React.MouseEvent,
  ) => {
    e.stopPropagation();
    setHistoryProductId(item.product_id);
    setHistoryProductName(item.product_name);
    setIsHistoryModalOpen(true);
  };

  const handleViewAllHistory = () => {
    setHistoryProductId(null);
    setHistoryProductName(null);
    setIsHistoryModalOpen(true);
  };

  const handleSaveWarehouseUpdate = async (data: any) => {
    console.log("[v0] Warehouse update data:", data);

    try {
      const payload: IStockCreatePayload = {
        product_id: data.productId,
        branch_id: data.branchId || 0,
        qty_receive: Number.parseInt(data.qtyReceive) || 0,
        qty_sale: Number.parseInt(data.qtySale) || 0,
        qty_gift: Number.parseInt(data.qtyGift) || 0,
        qty_use: Number.parseInt(data.qtyUse) || 0,
        note: data.note || "",
      };

      await createMutation.mutateAsync(payload);
      toast.success(
        selectedItem
          ? "Cập nhật sản phẩm thành công!"
          : "Tạo sản phẩm mới thành công!",
        {
          description: `Đã ${selectedItem ? "cập nhật" : "thêm"
            } sản phẩm "${data.productName}"`,
        },
      );
    } catch (error) {
      console.error("[v0] Error saving stock:", error);
      toast.error("Lỗi khi lưu dữ liệu kho", {
        description:
          error instanceof Error ? error.message : "Vui lòng thử lại sau",
      });
    }
  };

  const handleDeleteSelected = () => {
    if (selectedRows.length === 0) return;

    const confirmDelete = window.confirm(
      `Bạn có chắc chắn muốn xóa ${selectedRows.length} sản phẩm đã chọn?`,
    );

    if (!confirmDelete) return;

    const updatedData = warehouseData.filter(
      (item) => !selectedRows.includes(item.id),
    );

    setSelectedRows([]);
    setSelectAll(false);

    toast.success("Xóa thành công!", {
      description: `Đã xóa ${selectedRows.length} sản phẩm`,
    });
  };

  const getMonthFilterDisplayText = () => {
    if (timeFilter !== "thisMonth") return "Tháng này";

    switch (monthFilter) {
      case "currentMonth":
        return "Tháng này";
      case "lastMonth":
        return "Tháng trước";
      case "customMonth":
        if (customMonth && customYear) {
          return `Tháng ${customMonth}/${customYear}`;
        }
        return "Chọn tháng/năm";
      default:
        return "Tháng này";
    }
  };

  const getTimeFilterSummaryText = () => {
    if (timeFilter === "custom") {
      if (customDateFrom && customDateTo) {
        return `${customDateFrom} - ${customDateTo}`;
      }
      if (customDateFrom) return `Từ ${customDateFrom}`;
      if (customDateTo) return `Đến ${customDateTo}`;
      return "Tùy chỉnh";
    }
    return getMonthFilterDisplayText();
  };

  const selectedBranchName =
    selectedBranch === "0"
      ? "Kho tổng"
      : branches.find(
        (branch) => branch.id === Number.parseInt(selectedBranch, 10),
      )?.branch_name || "Chi nhánh";

  useEffect(() => {
    const now = new Date();
    let fromDate: string | undefined;
    let toDate: string | undefined;
    let month: number | undefined;
    let year: number | undefined;

    if (timeFilter === "custom") {
      fromDate = customDateFrom || undefined;
      toDate = customDateTo || undefined;
    } else {
      if (monthFilter === "lastMonth") {
        const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        month = d.getMonth() + 1;
        year = d.getFullYear();
      } else if (monthFilter === "customMonth") {
        const m = Number.parseInt(customMonth, 10);
        const y = Number.parseInt(customYear, 10);
        month = Number.isFinite(m) ? m : undefined;
        year = Number.isFinite(y) ? y : undefined;
      } else {
        month = now.getMonth() + 1;
        year = now.getFullYear();
      }
    }

    setSearchParams((prev) => {
      const next = {
        ...prev,
        text_search: searchTerm.trim(),
        from_date: fromDate,
        to_date: toDate,
        month,
        year,
      };

      const isSame =
        prev.text_search === next.text_search &&
        prev.from_date === next.from_date &&
        prev.to_date === next.to_date &&
        prev.month === next.month &&
        prev.year === next.year;

      return isSame ? prev : next;
    });
  }, [
    customDateFrom,
    customDateTo,
    customMonth,
    customYear,
    monthFilter,
    searchTerm,
    timeFilter,
  ]);

  return (
    <div className="flex-1 flex overflow-hidden bg-gradient-to-br from-violet-50 via-purple-50/30 to-pink-50/20">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleFileChange}
        className="hidden"
      />

      {showFilterSidebar && (
        <div className="w-[220px] bg-gradient-to-b from-white to-purple-50/30 border-r border-purple-200/50 flex-shrink-0 overflow-y-auto shadow-lg">
          <div className="p-5">
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-md">
                  <Package className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                  Chi nhánh
                </h3>
              </div>
              <Select
                value={searchParams.branch_id?.toString() ?? "0"}
                onValueChange={(value) => {
                  setSelectedBranch(value);
                  setSearchParams((prev) => ({
                    ...prev,
                    branch_id: Number.parseInt(value, 10),
                  }));
                }}
              >
                <SelectTrigger className="w-full text-left px-3 py-2.5 text-sm text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-cyan-50 rounded-lg border-2 border-blue-200/50 hover:border-blue-300 flex items-center justify-between transition-all shadow-sm hover:shadow-md">
                  <SelectValue placeholder="Chọn chi nhánh" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-slate-200 rounded-md shadow-lg">
                  <SelectItem
                    value="0"
                    className="text-sm py-2 px-3 cursor-pointer focus:bg-emerald-50 focus:text-emerald-700 rounded-sm"
                  >
                    Kho tổng
                  </SelectItem>
                  {branches.map((branch) => (
                    <SelectItem
                      key={branch.id}
                      value={branch.id.toString()}
                      className="text-sm py-2 px-3 cursor-pointer focus:bg-emerald-50 focus:text-emerald-700 rounded-sm"
                    >
                      {branch.branch_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-md">
                  <Calendar className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-sm font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Thời gian
                </h3>
              </div>
              <div className="space-y-3">
                <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-purple-50/50 transition-colors">
                  <Label
                    htmlFor="exportDate"
                    className="text-sm text-gray-700 cursor-pointer font-medium"
                  >
                    Ngày nhập/xuất
                  </Label>
                </div>

                <RadioGroup
                  value={timeFilter}
                  onValueChange={(value) => {
                    setTimeFilter(value);
                    if (value === "thisMonth") {
                      setIsMonthExpanded(!isMonthExpanded);
                    } else {
                      setIsMonthExpanded(false);
                    }
                  }}
                >
                  <div className="space-y-2">
                    <div
                      className="flex items-center space-x-2 p-2 rounded-lg hover:bg-purple-50/50 transition-colors group cursor-pointer"
                      onClick={() => {
                        setTimeFilter("thisMonth");
                        setIsMonthExpanded(!isMonthExpanded);
                      }}
                    >
                      <RadioGroupItem
                        value="thisMonth"
                        id="thisMonth"
                        className="border-purple-300 text-purple-600"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <Label
                        htmlFor="thisMonth"
                        className="text-sm text-gray-700 cursor-pointer flex items-center justify-between flex-1 font-medium"
                      >
                        <span>{getMonthFilterDisplayText()}</span>
                        <ChevronRight
                          className={`w-4 h-4 text-purple-400 group-hover:text-purple-600 transition-all ${isMonthExpanded ? "rotate-90" : ""
                            }`}
                        />
                      </Label>
                    </div>

                    {isMonthExpanded && timeFilter === "thisMonth" && (
                      <div className="pl-8 space-y-2 border-l-2 border-purple-200 ml-3">
                        <RadioGroup
                          value={monthFilter}
                          onValueChange={setMonthFilter}
                        >
                          <div className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-purple-50/50 transition-colors">
                            <RadioGroupItem
                              value="currentMonth"
                              id="currentMonth"
                              className="border-purple-300 text-purple-600 w-3.5 h-3.5"
                            />
                            <Label
                              htmlFor="currentMonth"
                              className="text-xs text-gray-600 cursor-pointer font-medium"
                            >
                              Tháng này
                            </Label>
                          </div>

                          <div className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-purple-50/50 transition-colors">
                            <RadioGroupItem
                              value="lastMonth"
                              id="lastMonth"
                              className="border-purple-300 text-purple-600 w-3.5 h-3.5"
                            />
                            <Label
                              htmlFor="lastMonth"
                              className="text-xs text-gray-600 cursor-pointer font-medium"
                            >
                              Tháng trước
                            </Label>
                          </div>

                          <div className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-purple-50/50 transition-colors">
                            <RadioGroupItem
                              value="customMonth"
                              id="customMonth"
                              className="border-purple-300 text-purple-600 w-3.5 h-3.5"
                            />
                            <Label
                              htmlFor="customMonth"
                              className="text-xs text-gray-600 cursor-pointer font-medium"
                            >
                              Chọn tháng/năm
                            </Label>
                          </div>
                        </RadioGroup>

                        {monthFilter === "customMonth" && (
                          <div className="space-y-2 pt-2">
                            <div>
                              <Label
                                htmlFor="customMonth"
                                className="text-xs font-semibold text-purple-700 mb-1 block"
                              >
                                Tháng
                              </Label>
                              <Select
                                value={customMonth}
                                onValueChange={setCustomMonth}
                              >
                                <SelectTrigger className="w-full h-8 text-xs border-purple-200 focus:border-purple-400">
                                  <SelectValue placeholder="Chọn tháng" />
                                </SelectTrigger>
                                <SelectContent>
                                  {Array.from(
                                    { length: 12 },
                                    (_, i) => i + 1,
                                  ).map((month) => (
                                    <SelectItem
                                      key={month}
                                      value={month.toString()}
                                      className="text-xs"
                                    >
                                      Tháng {month}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label
                                htmlFor="customYear"
                                className="text-xs font-semibold text-purple-700 mb-1 block"
                              >
                                Năm
                              </Label>
                              <Select
                                value={customYear}
                                onValueChange={setCustomYear}
                              >
                                <SelectTrigger className="w-full h-8 text-xs border-purple-200 focus:border-purple-400">
                                  <SelectValue placeholder="Chọn năm" />
                                </SelectTrigger>
                                <SelectContent>
                                  {Array.from(
                                    { length: 10 },
                                    (_, i) => new Date().getFullYear() - i,
                                  ).map((year) => (
                                    <SelectItem
                                      key={year}
                                      value={year.toString()}
                                      className="text-xs"
                                    >
                                      {year}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-purple-50/50 transition-colors group">
                    <RadioGroupItem
                      value="custom"
                      id="custom"
                      className="border-purple-300 text-purple-600"
                    />
                    <Label
                      htmlFor="custom"
                      className="text-sm text-gray-700 cursor-pointer flex items-center gap-1 font-medium"
                    >
                      <span>Tùy chỉnh</span>
                      <Calendar className="w-4 h-4 text-purple-400 group-hover:text-purple-600 transition-colors" />
                    </Label>
                  </div>
                </RadioGroup>

                {timeFilter === "custom" && (
                  <div className="space-y-2 pl-6 pt-2">
                    <div>
                      <Label
                        htmlFor="dateFrom"
                        className="text-xs font-semibold text-purple-700 mb-1 block"
                      >
                        Từ ngày
                      </Label>
                      <DateInputPicker
                        value={customDateFrom ? new Date(customDateFrom) : null}
                        onChange={(date) =>
                          setCustomDateFrom(
                            date ? format(date, "yyyy-MM-dd") : "",
                          )
                        }
                        inputClassName="w-full text-sm h-9 border-purple-200 focus:border-purple-400 focus:ring-purple-400 justify-between"
                      />
                    </div>
                    <div>
                      <Label
                        htmlFor="dateTo"
                        className="text-xs font-semibold text-purple-700 mb-1 block"
                      >
                        Đến ngày
                      </Label>
                      <DateInputPicker
                        value={customDateTo ? new Date(customDateTo) : null}
                        onChange={(date) =>
                          setCustomDateTo(
                            date ? format(date, "yyyy-MM-dd") : "",
                          )
                        }
                        inputClassName="w-full text-sm h-9 border-purple-200 focus:border-purple-400 focus:ring-purple-400 justify-between"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-gradient-to-r from-white via-purple-50/50 to-pink-50/50 backdrop-blur-sm border-b-2 border-purple-200/50 px-4 py-2.5 flex-shrink-0 shadow-md">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
              <Package className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Quản lý kho
            </h1>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Tìm kiếm theo mã/tên sản phẩm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-[30vw] h-8 pl-3 pr-10 text-sm border-2 border-purple-200 focus:border-purple-400 focus:ring-purple-400 rounded-lg shadow-sm"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                className={`h-8 w-8 p-0 border-2 transition-all shadow-md hover:shadow-lg ${showFilterSidebar
                    ? "bg-gradient-to-br from-purple-500 to-pink-500 border-purple-400 text-white hover:from-purple-600 hover:to-pink-600"
                    : "bg-white border-purple-300 hover:bg-purple-50"
                  }`}
                onClick={() => setShowFilterSidebar(!showFilterSidebar)}
              >
                <Filter className="w-3.5 h-3.5" />
              </Button>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                className="h-8 px-4 text-sm bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-600 hover:via-teal-600 hover:to-cyan-600 text-white rounded-lg shadow-lg hover:shadow-xl transition-all font-semibold"
                onClick={handleCreateProduct}
              >
                <Package className="w-3.5 h-3.5 mr-1.5" />
                Cập nhật kho
              </Button>
              <Button
                variant="outline"
                className="h-8 px-3 text-sm border-2 border-purple-300 hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 hover:text-white bg-white text-purple-700 font-semibold shadow-md hover:shadow-lg transition-all"
                onClick={handleViewAllHistory}
              >
                <History className="w-3.5 h-3.5 mr-1.5" />
                Lịch sử
              </Button>
              <Button
                variant="outline"
                className="h-8 px-3 text-sm border-2 border-emerald-300 hover:bg-gradient-to-r hover:from-emerald-500 hover:to-teal-500 hover:text-white bg-white text-emerald-700 font-semibold shadow-md hover:shadow-lg transition-all"
                onClick={handleImportExcel}
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Import file
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-8 px-3 text-sm border-2 border-blue-300 hover:bg-gradient-to-r hover:from-blue-500 hover:to-cyan-500 hover:text-white bg-white text-blue-700 font-semibold shadow-md hover:shadow-lg transition-all"
                  >
                    <Upload className="w-3.5 h-3.5 mr-1.5" />
                    Xuất file
                    <ChevronDown className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-48 border-2 border-blue-200 shadow-xl"
                >
                  <DropdownMenuItem
                    onClick={handleExportExcel}
                    className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-cyan-50"
                    disabled={isExportingStock}
                  >
                    <FileDown className="w-4 h-4 mr-2 text-blue-600" />
                    <span className="font-medium">
                      {isExportingStock ? "Đang xuất..." : "Xuất Excel"}
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={handleDownloadTemplate}
                    className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-cyan-50"
                  >
                    <Download className="w-4 h-4 mr-2 text-blue-600" />
                    <span className="font-medium">Tải template</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0 border-2 border-orange-300 hover:bg-gradient-to-br hover:from-orange-500 hover:to-amber-500 hover:text-white bg-white text-orange-600 hover:text-white shadow-md hover:shadow-lg transition-all"
                onClick={() => setIsSettingsModalOpen(true)}
              >
                <Settings className="w-3.5 h-3.5 text-orange-600 hover:text-white" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0 border-2 border-indigo-300 hover:bg-gradient-to-br hover:from-indigo-500 hover:to-purple-500 hover:text-white bg-white text-indigo-600 hover:text-white shadow-md hover:shadow-lg transition-all"
                onClick={() => setIsHelpModalOpen(true)}
              >
                <HelpCircle className="w-3.5 h-3.5 text-indigo-600 hover:text-white" />
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-6 scrollbar-thin">
            <div className="mb-2 flex items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full border border-purple-200 shadow-sm">
                <Package className="w-3.5 h-3.5 text-purple-600" />
                <span className="text-xs font-semibold text-purple-700">
                  Hiển thị {warehouseData.length} / {warehouseData.length} kết
                  quả
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-full border border-blue-200 shadow-sm">
                <span className="text-xs font-semibold text-blue-700">
                  {selectedBranchName}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-fuchsia-100 to-violet-100 rounded-full border border-fuchsia-200 shadow-sm">
                <Calendar className="w-3.5 h-3.5 text-fuchsia-600" />
                <span className="text-xs font-semibold text-fuchsia-700">
                  {getTimeFilterSummaryText()}
                </span>
              </div>
              {selectedRows.length > 0 && (
                <>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-full border border-blue-200 shadow-sm">
                    <AlertCircle className="w-3.5 h-3.5 text-blue-600" />
                    <span className="text-xs font-semibold text-blue-700">
                      Đã chọn {selectedRows.length} dòng
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeleteSelected}
                    className="h-6 px-2 py-1 text-xs bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white border-0 shadow-md hover:shadow-lg rounded-full transition-all font-semibold"
                  >
                    <Trash2 className="w-3 h-3 mr-1.5" />
                    Xóa ({selectedRows.length})
                  </Button>
                </>
              )}
            </div>
            <div className="bg-white rounded-2xl shadow-xl border-2 border-purple-200/50 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[2000px]">
                  <thead className="bg-gradient-to-r from-violet-500 via-purple-500 to-pink-500 border-b-2 border-purple-300">
                    <tr>
                      <th className="px-4 py-3 text-left w-12">
                        <Checkbox
                          checked={selectAll}
                          onCheckedChange={handleSelectAll}
                          className="border-white data-[state=checked]:bg-white data-[state=checked]:text-purple-600"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[140px]">
                        Mã sản phẩm
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[200px]">
                        Tên sản phẩm
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[140px]">
                        Tồn kho
                      </th>

                      {selectedBranch !== "0" ? (
                        <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[140px]">
                          SP nhập từ Kho khác
                        </th>
                      ) : (
                        <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[140px]">
                          SP Nhập về
                        </th>
                      )}

                      {selectedBranch === "0" && (
                        <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[180px]">
                          SP xuất cho chi nhánh
                        </th>
                      )}
                      {selectedBranch !== "0" && (
                        <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[200px]">
                          SP xuất sang cơ sở khác
                        </th>
                      )}

                      <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[120px]">
                        Đơn vị
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[100px]">
                        Ngày nhập/xuất
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[120px]">
                        Người thực hiện
                      </th>
                      {selectedBranch !== "0" && (
                        <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[100px]">
                          Sản phẩm bán
                        </th>
                      )}
                      {selectedBranch !== "0" && (
                        <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[100px]">
                          Sản phẩm tặng
                        </th>
                      )}
                      {selectedBranch !== "0" && (
                        <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[120px]">
                          Sản phẩm dùng Spa
                        </th>
                      )}

                      <th className="px-4 py-3 text-left text-xs font-bold text-white whitespace-nowrap min-w-[150px]">
                        Ghi chú
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-100">
                    {warehouseData.map((item, index) => (
                      <tr
                        key={`${item.id}-${index}`}
                        onClick={() => handleEditProduct(item)}
                        className={`hover:bg-gradient-to-r hover:from-purple-50 hover:via-pink-50/30 hover:to-purple-50 transition-all cursor-pointer ${selectedRows.includes(item.id)
                            ? "bg-gradient-to-r from-purple-100/50 to-pink-100/50"
                            : index % 2 === 0
                              ? "bg-white"
                              : "bg-purple-50/20"
                          }`}
                      >
                        <td
                          className="px-4 py-3 w-12"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={selectedRows.includes(item.id)}
                            onCheckedChange={(checked) =>
                              handleSelectRow(item.id, checked as boolean)
                            }
                            className="border-purple-300 data-[state=checked]:bg-gradient-to-br data-[state=checked]:from-purple-500 data-[state=checked]:to-pink-500"
                          />
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-purple-700 whitespace-nowrap min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <span>#{item.product_code}</span>
                            <button
                              onClick={(e) => handleViewProductHistory(item, e)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-purple-900"
                              title="Xem lịch sử"
                            >
                              <History className="w-3.5 h-3.5 text-purple-500 hover:text-purple-700" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900 whitespace-nowrap min-w-[200px]">
                          {item.product_name}
                        </td>
                        <td className="px-4 py-3 text-sm whitespace-nowrap min-w-[140px]">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-700 rounded-full font-semibold text-xs border border-blue-200">
                            {item.current_remain}
                          </span>

                        </td>
                        <td className="px-4 py-3 text-sm whitespace-nowrap min-w-[140px]">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-700 rounded-full font-semibold text-xs border border-emerald-200">
                            {item.qty_receive}
                          </span>
                        </td>
                        {selectedBranch === "0" && (
                          <td className="px-4 py-3 text-sm whitespace-nowrap min-w-[140px]">
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-700 rounded-full font-semibold text-xs border border-emerald-200">
                              {item.qty_transfer_to_branch}
                            </span>
                          </td>
                        )}
                        {selectedBranch !== "0" && (
                          <td className="px-4 py-3 text-sm text-center whitespace-nowrap min-w-[180px]">
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gradient-to-br from-violet-100 to-fuchsia-100 text-violet-700 rounded-lg font-bold text-xs border border-violet-200">
                              {item.qty_transfer_to_branch}
                            </span>
                          </td>
                        )}

                        <td className="px-4 py-3 text-sm text-gray-600 font-medium whitespace-nowrap min-w-[100px]">
                          {item.unit}
                        </td>
                        <td className="px-4 py-3 text-sm text-left whitespace-nowrap min-w-[120px]">
                          {getDateTime(item.created_date, "date")}
                        </td>
                        <td className="px-4 py-3 text-sm text-left whitespace-nowrap min-w-[120px]">
                          {item.employee_name || item.created_by}
                        </td>
                        {selectedBranch !== "0" && (
                          <td className="px-4 py-3 text-sm text-center whitespace-nowrap min-w-[100px]">
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gradient-to-br from-orange-100 to-amber-100 text-orange-700 rounded-lg font-bold text-xs border border-orange-200">
                              {item.qty_sale}
                            </span>
                          </td>
                        )}
                        {selectedBranch !== "0" && (
                          <td className="px-4 py-3 text-sm text-center whitespace-nowrap min-w-[100px]">
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gradient-to-br from-pink-100 to-rose-100 text-pink-700 rounded-lg font-bold text-xs border border-pink-200">
                              {item.qty_gift}
                            </span>
                          </td>
                        )}
                        {selectedBranch !== "0" && (
                          <td className="px-4 py-3 text-sm text-center whitespace-nowrap min-w-[100px]">
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-700 rounded-lg font-bold text-xs border border-indigo-200">
                              {item.qty_use}
                            </span>
                          </td>
                        )}
                        <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap min-w-[150px]">
                          {item.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {warehouseData.length === 0 && (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
                      <Package className="w-8 h-8 text-purple-500" />
                    </div>
                    <p className="text-gray-500 font-medium mb-4">
                      Không tìm thấy kết quả phù hợp
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 hover:from-purple-600 hover:to-pink-600 shadow-md hover:shadow-lg"
                      onClick={() => {
                        setSearchTerm("");
                        setSelectedBranch("0");
                        setSearchParams((prev) => ({
                          ...prev,
                          branch_id: 0,
                          text_search: "",
                        }));
                        setShowExportDate(false);
                        setTimeFilter("thisMonth");
                      }}
                    >
                      Xóa bộ lọc
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {hasNextPage && (
              <div className="flex justify-center mt-4 mb-8">
                <Button
                  variant="outline"
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className="bg-white border-purple-200 hover:bg-purple-50 text-purple-700 font-medium shadow-sm"
                >
                  {isFetchingNextPage ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang tải thêm...
                    </>
                  ) : (
                    "Tải thêm dữ liệu"
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>

        <WarehouseUpdateModal
          isOpen={isUpdateModalOpen}
          onClose={() => setIsUpdateModalOpen(false)}
          selectedItem={selectedItem}
          currentBranchId={
            Number.parseInt(selectedBranch)
          }
        />

        <WarehouseSettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
        />

        <WarehouseHelpModal
          isOpen={isHelpModalOpen}
          onClose={() => setIsHelpModalOpen(false)}
        />

        <WarehouseHistoryModal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          productId={historyProductId}
          productName={historyProductName}
          branchId={Number.parseInt(selectedBranch)}
          initialSearchTerm={searchParams.text_search}
        />
      </div>
    </div>
  );
}
