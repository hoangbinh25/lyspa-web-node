"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { DateInputPicker } from "@/components/ui/date-input-picker"
import { Input } from "@/components/ui/input"
import { History, Package, Calendar, User, TrendingUp, TrendingDown, Search, X, FileText, Download, Building2, ArrowRightLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import { useGetStockHistories } from "@/queries/stock"

interface WarehouseHistoryModalProps {
  isOpen: boolean
  onClose: () => void
  productId?: number | null
  productName?: string | null
  branchId?: number
  initialSearchTerm?: string
}

export function WarehouseHistoryModal({
  isOpen,
  onClose,
  productId,
  productName,
  branchId,
  initialSearchTerm = "",
}: WarehouseHistoryModalProps) {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm)
  const [dateFilter, setDateFilter] = useState("all")
  const [customDateFrom, setCustomDateFrom] = useState("")
  const [customDateTo, setCustomDateTo] = useState("")
  const isMainWarehouse = branchId === 0

  const { data: historyResponse, isLoading } = useGetStockHistories(
    {
      branch_id: branchId,
      from_date: customDateFrom || undefined,
      to_date: customDateTo || undefined,
      text_search: searchTerm || undefined,
      page_size: 50,
    },
    {
      enabled: isOpen,
    },
  )

  const historyData = historyResponse?.items || []

  const filteredByProduct = productId ? historyData.filter((item) => item.product_id === productId) : historyData

  const filteredHistory = filteredByProduct

  const sortedHistory = [...filteredHistory].sort(
    (a, b) => new Date(b.created_date).getTime() - new Date(a.created_date).getTime(),
  )

  const handleClearFilters = () => {
    setSearchTerm("")
    setDateFilter("all")
    setCustomDateFrom("")
    setCustomDateTo("")
  }

  const handleDateFilterChange = (value: string) => {
    setDateFilter(value)
    const today = new Date()

    switch (value) {
      case "today":
        setCustomDateFrom(format(today, "yyyy-MM-dd"))
        setCustomDateTo(format(today, "yyyy-MM-dd"))
        break
      case "week":
        const weekAgo = new Date(today)
        weekAgo.setDate(weekAgo.getDate() - 7)
        setCustomDateFrom(format(weekAgo, "yyyy-MM-dd"))
        setCustomDateTo(format(today, "yyyy-MM-dd"))
        break
      case "month":
        const monthAgo = new Date(today)
        monthAgo.setMonth(monthAgo.getMonth() - 1)
        setCustomDateFrom(format(monthAgo, "yyyy-MM-dd"))
        setCustomDateTo(format(today, "yyyy-MM-dd"))
        break
      case "all":
        setCustomDateFrom("")
        setCustomDateTo("")
        break
      case "custom":
        // Keep current custom dates
        break
    }
  }

  const handleDownloadCSV = () => {
    const headers = [
      "ID",
      "Ngày nhập/xuất",
      "Chi nhánh",
      "Từ kho",
      "Đến kho",
      "Mã sản phẩm",
      "Tên sản phẩm",
      "SL nhập",
      "SL bán",
      "SL tặng",
      "SL dùng Spa",
      "SL chuyển CN",
      "Tồn sau thay đổi",
      "Người tạo",
      "Ghi chú",
    ]

    const rows = sortedHistory.map((record) =>
      [
        record.id,
        format(new Date(record.created_date), "dd/MM/yyyy HH:mm", { locale: vi }),
        `"${record.branch_name || "Kho tổng"}"`,
        `"${record.transfer_from_branch_name || ""}"`,
        `"${record.transfer_to_branch_name || ""}"`,
        record.product_code,
        `"${record.product_name}"`,
        record.qty_receive,
        record.qty_sale,
        record.qty_gift,
        record.qty_use,
        record.qty_transfer_to_branch,
        record.qty_after_change,
        record.employee_name || record.created_by,
        `"${record.note || ""}"`,
      ].join(","),
    )

    const csv = [headers.join(","), ...rows].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)

    const filename = productName
      ? `lich-su-kho-${productName.replace(/\s+/g, "-")}-${format(new Date(), "yyyyMMdd")}.csv`
      : `lich-su-kho-${format(new Date(), "yyyyMMdd")}.csv`

    link.setAttribute("href", url)
    link.setAttribute("download", filename)
    link.style.visibility = "hidden"

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast.success("Đã tải xuống file CSV!")
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent showCloseButton={false} className="min-w-4xl h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader className="border-b pb-2.5 px-4">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base font-semibold text-gray-800 flex items-center gap-1.5">
              <History className="w-4 h-4 text-purple-600" />
              Lịch sử kho
              {productName && <span className="text-xs font-normal text-gray-500 ml-1">• {productName}</span>}
            </DialogTitle>
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDownloadCSV}
                className="h-7 px-2 text-xs text-green-600 hover:bg-green-50"
                disabled={sortedHistory.length === 0}
              >
                <Download className="w-3.5 h-3.5" />
              </Button>
              <Button variant="ghost" size="sm" onClick={onClose} className="h-7 px-2 text-xs">
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="px-4 py-2 border-b bg-gray-50/50">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <Input
                type="text"
                placeholder="Tìm kiếm..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 h-8 text-xs"
                disabled={!!productId}
              />
            </div>

            <Select value={dateFilter} onValueChange={handleDateFilterChange}>
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="today">Hôm nay</SelectItem>
                <SelectItem value="week">7 ngày</SelectItem>
                <SelectItem value="month">30 ngày</SelectItem>
                <SelectItem value="custom">Tùy chỉnh</SelectItem>
              </SelectContent>
            </Select>

            {dateFilter === "custom" && (
              <>
                <DateInputPicker
                  value={customDateFrom ? new Date(customDateFrom) : null}
                  onChange={(date) => setCustomDateFrom(date ? format(date, "yyyy-MM-dd") : "")}
                  inputClassName="w-[130px] h-8 text-xs justify-between"
                />
                <DateInputPicker
                  value={customDateTo ? new Date(customDateTo) : null}
                  onChange={(date) => setCustomDateTo(date ? format(date, "yyyy-MM-dd") : "")}
                  inputClassName="w-[130px] h-8 text-xs justify-between"
                />
              </>
            )}

            {(searchTerm || dateFilter !== "all") && (
              <Button variant="ghost" size="sm" onClick={handleClearFilters} className="h-8 px-2 text-xs">
                <X className="w-3 h-3" />
              </Button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-sm text-gray-500">Đang tải...</div>
            </div>
          ) : sortedHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
                <History className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-sm text-gray-500 font-medium mb-1">Không có lịch sử</p>
              <p className="text-xs text-gray-400">
                {productName ? "Sản phẩm chưa có lịch sử" : "Chưa có bản ghi nào"}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {sortedHistory.map((item, index) => {
                const hasTransferIn = item.qty_receive > 0 && !!item.transfer_from_branch_name
                const hasTransferOut = item.qty_transfer_to_branch > 0 && !!item.transfer_to_branch_name
                const sourceWarehouseLabel = item.transfer_from_branch_name || "Kho nguồn"
                const destinationWarehouseLabel = item.transfer_to_branch_name || "Chi nhánh nhận"

                return (
                <div
                  key={item.id}
                  className={cn(
                    "relative border rounded-md p-2.5 transition-all hover:shadow-sm hover:border-purple-300",
                    "bg-white border-gray-200",
                  )}
                >
                  {index < sortedHistory.length - 1 && (
                    <div className="absolute left-[16px] top-[38px] w-px h-[calc(100%+6px)] bg-purple-200" />
                  )}

                  <div className="flex gap-2.5">
                    <div className="flex-shrink-0">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center shadow-sm relative z-10 bg-gradient-to-br from-purple-500 to-pink-500">
                        <Package className="w-3.5 h-3.5 text-white" />
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <h4 className="font-semibold text-[13px] text-gray-900 truncate">{item.product_name}</h4>
                          <span className="text-[11px] text-gray-500 flex-shrink-0">#{item.product_code}</span>
                        </div>

                        <div className="flex items-center gap-2.5 text-[11px] text-gray-500 flex-shrink-0">
                          <div className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            {item.branch_name || "Kho tổng"}
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(item.created_date), "HH:mm dd/MM", { locale: vi })}
                          </div>
                          {(item.employee_name || item.created_by) && (
                            <div className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              <span className="max-w-[80px] truncate">{item.employee_name || item.created_by}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.qty_receive > 0 && (
                          <div className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-blue-50 rounded border border-blue-200">
                            <TrendingUp className="w-2.5 h-2.5 text-blue-600" />
                            <span className="text-[9px] text-blue-600">NHẬP</span>
                            <span className="text-[11px] font-bold text-blue-900">{item.qty_receive}</span>
                          </div>
                        )}

                        {item.qty_sale > 0 && (
                          <div className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-orange-50 rounded border border-orange-200">
                            <TrendingDown className="w-2.5 h-2.5 text-orange-600" />
                            <span className="text-[9px] text-orange-600">BÁN</span>
                            <span className="text-[11px] font-bold text-orange-900">{item.qty_sale}</span>
                          </div>
                        )}

                        {item.qty_gift > 0 && (
                          <div className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-pink-50 rounded border border-pink-200">
                            <TrendingDown className="w-2.5 h-2.5 text-pink-600" />
                            <span className="text-[9px] text-pink-600">TẶNG</span>
                            <span className="text-[11px] font-bold text-pink-900">{item.qty_gift}</span>
                          </div>
                        )}

                        {item.qty_use > 0 && (
                          <div className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-indigo-50 rounded border border-indigo-200">
                            <TrendingDown className="w-2.5 h-2.5 text-indigo-600" />
                            <span className="text-[9px] text-indigo-600">DÙNG</span>
                            <span className="text-[11px] font-bold text-indigo-900">{item.qty_use}</span>
                          </div>
                        )}

                        {item.qty_transfer_to_branch > 0 && (
                          <div className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-violet-50 rounded border border-violet-200">
                            <TrendingDown className="w-2.5 h-2.5 text-violet-600" />
                            <span className="text-[9px] text-violet-600">XUẤT CN</span>
                            <span className="text-[11px] font-bold text-violet-900">{item.qty_transfer_to_branch}</span>
                          </div>
                        )}

                        <div className="w-px h-4 bg-gray-300 mx-0.5" />

                        <div className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-emerald-50 rounded border border-emerald-300">
                          <Package className="w-2.5 h-2.5 text-emerald-600" />
                          <span className="text-[9px] text-emerald-600 font-medium">TỒN CUỐI</span>
                          <span className="text-[11px] font-bold text-emerald-900">{item.qty_after_change}</span>
                        </div>

                        {item.note && (
                          <>
                            <div className="w-px h-4 bg-gray-300 mx-0.5" />
                            <div className="flex items-center gap-0.5 text-[10px] text-gray-500 italic max-w-[200px]">
                              <FileText className="w-2.5 h-2.5 flex-shrink-0" />
                              <span className="truncate">{item.note}</span>
                            </div>
                          </>
                        )}
                      </div>

                      {(hasTransferIn || hasTransferOut) && (
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {hasTransferIn && (
                            <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-gradient-to-r from-blue-50 to-cyan-50 px-2.5 py-2">
                              <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-white/90 text-blue-600">
                                <ArrowRightLeft className="h-3.5 w-3.5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-blue-600">
                                  {isMainWarehouse ? "Nhập từ chi nhánh" : "Nhập từ kho"}
                                </p>
                                <p
                                  className="truncate text-xs font-semibold text-blue-900"
                                  title={sourceWarehouseLabel}
                                >
                                  {sourceWarehouseLabel}
                                </p>
                              </div>
                              <div className="shrink-0 rounded-md border border-blue-200 bg-white/90 px-2 py-1 text-right">
                                <p className="text-[9px] text-blue-600">Số lượng</p>
                                <p className="text-sm font-bold leading-none text-blue-900">
                                  {item.qty_receive}
                                </p>
                              </div>
                            </div>
                          )}

                          {hasTransferOut && (
                            <div className="flex items-center gap-2 rounded-lg border border-violet-200 bg-gradient-to-r from-violet-50 to-fuchsia-50 px-2.5 py-2">
                              <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-200 bg-white/90 text-violet-600">
                                <Building2 className="h-3.5 w-3.5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-violet-600">
                                  {isMainWarehouse ? "Xuất về chi nhánh" : "Chuyển đến"}
                                </p>
                                <p
                                  className="truncate text-xs font-semibold text-violet-900"
                                  title={destinationWarehouseLabel}
                                >
                                  {destinationWarehouseLabel}
                                </p>
                              </div>
                              <div className="shrink-0 rounded-md border border-violet-200 bg-white/90 px-2 py-1 text-right">
                                <p className="text-[9px] text-violet-600">Số lượng</p>
                                <p className="text-sm font-bold leading-none text-violet-900">
                                  {item.qty_transfer_to_branch}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="border-t px-4 py-2 bg-gray-50/50">
          <div className="text-xs text-gray-500">
            <span className="font-semibold text-gray-700">{sortedHistory.length}</span> bản ghi
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
