"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { DateInputPicker } from "@/components/ui/date-input-picker"
import { Input } from "@/components/ui/input"
import { NumberInput } from "@/components/ui/number-input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useCreateVoucherBatch, useUpdateVoucherBatch, useGetVoucherList } from "@/queries/promotion"
import { toast } from "sonner"
import { X, Plus, Search, Download, Inbox } from "lucide-react"
import { GenerateVouchersModal } from "./generate-vouchers-modal"
import { format } from "date-fns"

interface VoucherBatchModalProps {
  isOpen: boolean
  onClose: () => void
  mode: "create" | "edit"
  promotionId: number
  batch?: any
}

export function VoucherBatchModal({ isOpen, onClose, mode, promotionId, batch }: VoucherBatchModalProps) {
  const [activeTab, setActiveTab] = useState<"info" | "apply" | "vouchers">("info")
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false)
  const [voucherSearch, setVoucherSearch] = useState("")

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    discount_value: 0,
    discount_type: "VND" as "VND" | "%",
    status: "active" as "active" | "inactive",
    min_order_value: 0,
    from_date: "",
    to_date: "",
    apply_by_month: false,
    apply_by_day: false,
    apply_by_weekday: false,
    apply_by_hour: false,
    apply_all_branches: true,
    apply_specific_branch: false,
    apply_all_customers: true,
    apply_customer_group: false,
    apply_all_accounts: true,
    apply_specific_account: false,
    allow_multiple_vouchers: false,
  })

  const { mutate: createBatch, isPending: isCreating } = useCreateVoucherBatch()
  const { mutate: updateBatch, isPending: isUpdating } = useUpdateVoucherBatch()

  const { data: vouchers } = useGetVoucherList(batch?.id || 0)

  useEffect(() => {
    if (mode === "edit" && batch) {
      setFormData({
        name: batch.name || "",
        code: batch.code || "",
        discount_value: batch.discount_value || 0,
        discount_type: batch.discount_type || "VND",
        status: batch.status || "active",
        min_order_value: batch.min_order_value || 0,
        from_date: batch.from_date ? new Date(batch.from_date).toISOString().slice(0, 16) : "",
        to_date: batch.to_date ? new Date(batch.to_date).toISOString().slice(0, 16) : "",
        apply_by_month: batch.apply_by_month || false,
        apply_by_day: batch.apply_by_day || false,
        apply_by_weekday: batch.apply_by_weekday || false,
        apply_by_hour: batch.apply_by_hour || false,
        apply_all_branches: batch.apply_all_branches ?? true,
        apply_specific_branch: batch.apply_specific_branch || false,
        apply_all_customers: batch.apply_all_customers ?? true,
        apply_customer_group: batch.apply_customer_group || false,
        apply_all_accounts: batch.apply_all_accounts ?? true,
        apply_specific_account: batch.apply_specific_account || false,
        allow_multiple_vouchers: batch.allow_multiple_vouchers || false,
      })
    } else {
      setFormData({
        name: "",
        code: "",
        discount_value: 0,
        discount_type: "VND",
        status: "active",
        min_order_value: 0,
        from_date: "",
        to_date: "",
        apply_by_month: false,
        apply_by_day: false,
        apply_by_weekday: false,
        apply_by_hour: false,
        apply_all_branches: true,
        apply_specific_branch: false,
        apply_all_customers: true,
        apply_customer_group: false,
        apply_all_accounts: true,
        apply_specific_account: false,
        allow_multiple_vouchers: false,
      })
    }
  }, [mode, batch, isOpen])

  const handleSubmit = () => {
    if (!formData.name || !formData.from_date || !formData.to_date) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc")
      return
    }

    const body = {
      ...formData,
      from_date: new Date(formData.from_date).toISOString(),
      to_date: new Date(formData.to_date).toISOString(),
      promotion_id: promotionId,
    }

    if (mode === "create") {
      createBatch(body, {
        onSuccess: () => {
          toast.success("Tạo chương trình voucher thành công")
          onClose()
        },
        onError: () => {
          toast.error("Tạo chương trình voucher thất bại")
        },
      })
    } else {
      updateBatch(
        { ...body, id: batch.id },
        {
          onSuccess: () => {
            toast.success("Cập nhật chương trình voucher thành công")
            onClose()
          },
          onError: () => {
            toast.error("Cập nhật chương trình voucher thất bại")
          },
        },
      )
    }
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent showCloseButton={false} className="max-w-6xl max-h-[90vh] overflow-y-auto modal-depth glass-effect">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-semibold">
                {mode === "create" ? "Thêm chương trình voucher" : "Cập nhật chương trình voucher"}
              </DialogTitle>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition-colors duration-200 hover:scale-110 transform"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </DialogHeader>

          <div className="flex space-x-4 border-b border-gray-200">
            <button
              onClick={() => setActiveTab("info")}
              className={`pb-2 px-1 text-sm font-medium transition-all duration-200 relative ${
                activeTab === "info" ? "text-[#4a90e2]" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Thông tin
              {activeTab === "info" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#4a90e2] to-[#357abd]" />
              )}
            </button>
            <button
              onClick={() => setActiveTab("apply")}
              className={`pb-2 px-1 text-sm font-medium transition-all duration-200 relative ${
                activeTab === "apply" ? "text-[#4a90e2]" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Áp dụng
              {activeTab === "apply" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#4a90e2] to-[#357abd]" />
              )}
            </button>
            <button
              onClick={() => setActiveTab("vouchers")}
              className={`pb-2 px-1 text-sm font-medium transition-all duration-200 relative ${
                activeTab === "vouchers" ? "text-[#4a90e2]" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Danh sách voucher
              {activeTab === "vouchers" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#4a90e2] to-[#357abd]" />
              )}
            </button>
          </div>

          {/* Tab Content */}
          <div className="py-4">
            {activeTab === "info" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="batch_code" className="font-medium">
                      Mã chương trình
                    </Label>
                    <Input
                      id="batch_code"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      placeholder="Tự động tạo nếu để trống"
                      disabled={mode === "edit"}
                      className="input-depth mt-1"
                    />
                  </div>

                  <div className="flex items-end space-x-2">
                    <div className="flex-1">
                      <Label className="font-medium">Tính trạng</Label>
                      <RadioGroup
                        value={formData.status}
                        onValueChange={(value: "active" | "inactive") => setFormData({ ...formData, status: value })}
                        className="flex space-x-4 mt-2"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="active" id="active" />
                          <Label htmlFor="active" className="font-normal">
                            Kích hoạt
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="inactive" id="inactive" />
                          <Label htmlFor="inactive" className="font-normal">
                            Chưa áp dụng
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="batch_name" className="font-medium">
                      Tên chương trình <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="batch_name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Nhập tên chương trình"
                      className="input-depth mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="min_order" className="font-medium">
                      Tổng tiền hàng
                    </Label>
                    <NumberInput
                      value={formData.min_order_value}
                      onChange={(value) =>
                        setFormData({
                          ...formData,
                          min_order_value: value,
                        })
                      }
                      isMoney
                      className="input-depth mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="discount" className="font-medium">
                      Mệnh giá
                    </Label>
                    <div className="flex space-x-2 mt-1">
                      <NumberInput
                        value={formData.discount_value}
                        onChange={(value) =>
                          setFormData({
                            ...formData,
                            discount_value: value,
                          })
                        }
                        isMoney={formData.discount_type === "VND"}
                        maxDecimal={formData.discount_type === "%" ? 2 : 0}
                        className="flex-1 input-depth"
                      />
                      <div className="flex shadow-sm rounded-md overflow-hidden">
                        <Button
                          type="button"
                          variant={formData.discount_type === "VND" ? "default" : "outline"}
                          onClick={() => setFormData({ ...formData, discount_type: "VND" })}
                          className={`rounded-none ${
                            formData.discount_type === "VND"
                              ? "bg-gradient-to-r from-[#10b981] to-[#059669] text-white shadow-md"
                              : ""
                          }`}
                        >
                          VND
                        </Button>
                        <Button
                          type="button"
                          variant={formData.discount_type === "%" ? "default" : "outline"}
                          onClick={() => setFormData({ ...formData, discount_type: "%" })}
                          className={`rounded-none ${
                            formData.discount_type === "%"
                              ? "bg-gradient-to-r from-[#10b981] to-[#059669] text-white shadow-md"
                              : ""
                          }`}
                        >
                          %
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="multiple"
                    checked={formData.allow_multiple_vouchers}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        allow_multiple_vouchers: checked as boolean,
                      })
                    }
                  />
                  <Label htmlFor="multiple" className="font-normal">
                    Áp dụng gộp nhiều voucher trên một hóa đơn
                  </Label>
                </div>
              </div>
            )}

            {activeTab === "apply" && (
              <div className="space-y-6">
                {/* Time Application */}
                <div className="bg-gradient-to-r from-gray-50 to-blue-50/20 p-4 rounded-lg border border-gray-200">
                  <h3 className="font-semibold text-[#323130] mb-3">Thời gian áp dụng</h3>
                  <div className="flex items-center space-x-4">
                    <RadioGroup value="always" onValueChange={() => {}} className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="always" id="always" />
                        <Label htmlFor="always" className="font-normal">
                          Hiệu lực từ
                        </Label>
                      </div>
                    </RadioGroup>
                    <DateInputPicker
                      value={formData.from_date ? new Date(formData.from_date) : null}
                      onChange={(date) =>
                        setFormData({
                          ...formData,
                          from_date: date ? `${format(date, "yyyy-MM-dd")}T00:00` : "",
                        })
                      }
                      inputClassName="w-48 input-depth justify-between"
                    />
                    <span>Đến</span>
                    <DateInputPicker
                      value={formData.to_date ? new Date(formData.to_date) : null}
                      onChange={(date) =>
                        setFormData({
                          ...formData,
                          to_date: date ? `${format(date, "yyyy-MM-dd")}T23:59` : "",
                        })
                      }
                      inputClassName="w-48 input-depth justify-between"
                    />
                  </div>
                </div>

                {/* Application Scope */}
                <div className="bg-gradient-to-r from-gray-50 to-blue-50/20 p-4 rounded-lg border border-gray-200">
                  <h3 className="font-semibold text-[#323130] mb-3">Phạm vi áp dụng</h3>
                  <div className="grid grid-cols-2 gap-6">
                    {/* Branch */}
                    <div className="space-y-2">
                      <RadioGroup
                        value={formData.apply_all_branches ? "all" : "specific"}
                        onValueChange={(value) =>
                          setFormData({
                            ...formData,
                            apply_all_branches: value === "all",
                            apply_specific_branch: value === "specific",
                          })
                        }
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="all" id="all_branches" />
                          <Label htmlFor="all_branches" className="font-normal">
                            Toàn hệ thống
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="specific" id="specific_branch" />
                          <Label htmlFor="specific_branch" className="font-normal">
                            Chi nhánh
                          </Label>
                        </div>
                      </RadioGroup>
                      {formData.apply_specific_branch && (
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn chi nhánh áp dụng ..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="branch1">Chi nhánh 1</SelectItem>
                            <SelectItem value="branch2">Chi nhánh 2</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    {/* Customer */}
                    <div className="space-y-2">
                      <RadioGroup
                        value={formData.apply_all_customers ? "all" : "specific"}
                        onValueChange={(value) =>
                          setFormData({
                            ...formData,
                            apply_all_customers: value === "all",
                            apply_customer_group: value === "specific",
                          })
                        }
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="all" id="all_customers" />
                          <Label htmlFor="all_customers" className="font-normal">
                            Toàn bộ khách hàng
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="specific" id="customer_group" />
                          <Label htmlFor="customer_group" className="font-normal">
                            Nhóm khách hàng
                          </Label>
                        </div>
                      </RadioGroup>
                      {formData.apply_customer_group && (
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn nhóm khách hàng áp dụng ..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="vip">VIP</SelectItem>
                            <SelectItem value="regular">Thường</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    {/* Account */}
                    <div className="space-y-2">
                      <RadioGroup
                        value={formData.apply_all_accounts ? "all" : "specific"}
                        onValueChange={(value) =>
                          setFormData({
                            ...formData,
                            apply_all_accounts: value === "all",
                            apply_specific_account: value === "specific",
                          })
                        }
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="all" id="all_accounts" />
                          <Label htmlFor="all_accounts" className="font-normal">
                            Toàn bộ tài khoản tạo
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="specific" id="specific_account" />
                          <Label htmlFor="specific_account" className="font-normal">
                            Tài khoản tạo
                          </Label>
                        </div>
                      </RadioGroup>
                      {formData.apply_specific_account && (
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn tài khoản tạo áp dụng ..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="account1">Tài khoản 1</SelectItem>
                            <SelectItem value="account2">Tài khoản 2</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "vouchers" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Tìm kiếm mã voucher"
                      value={voucherSearch}
                      onChange={(e) => setVoucherSearch(e.target.value)}
                      className="pl-10 input-depth"
                    />
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setIsGenerateModalOpen(true)}
                    className="bg-gradient-to-r from-[#10b981] to-[#059669] text-white button-depth hover:from-[#059669] hover:to-[#047857]"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Danh sách voucher
                  </Button>
                </div>

                <div className="border rounded-lg card-elevated overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gradient-to-r from-gray-50 to-blue-50/30 border-b">
                      <tr>
                        <th className="text-left p-3 text-sm font-medium text-[#323130]">
                          <Checkbox />
                        </th>
                        <th className="text-left p-3 text-sm font-medium text-[#323130]">Mã voucher</th>
                        <th className="text-left p-3 text-sm font-medium text-[#323130]">Người mua</th>
                        <th className="text-left p-3 text-sm font-medium text-[#323130]">Ngày phát hành</th>
                        <th className="text-left p-3 text-sm font-medium text-[#323130]">Ngày hết hạn</th>
                        <th className="text-left p-3 text-sm font-medium text-[#323130]">Ngày sử dụng</th>
                        <th className="text-left p-3 text-sm font-medium text-[#323130]">Giá bán</th>
                        <th className="text-left p-3 text-sm font-medium text-[#323130]">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!vouchers || vouchers.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-12">
                            <div className="flex flex-col items-center justify-center text-gray-400">
                              <Inbox className="w-16 h-16 mb-4 opacity-50" />
                              <p className="font-medium">Không tìm thấy kết quả nào phù hợp</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        vouchers.map((voucher: any) => (
                          <tr key={voucher.id} className="border-b hover:bg-blue-50/30 transition-colors duration-150">
                            <td className="p-3">
                              <Checkbox />
                            </td>
                            <td className="p-3 text-sm">{voucher.code}</td>
                            <td className="p-3 text-sm">{voucher.buyer}</td>
                            <td className="p-3 text-sm">{new Date(voucher.issue_date).toLocaleString("vi-VN")}</td>
                            <td className="p-3 text-sm">{new Date(voucher.expiry_date).toLocaleString("vi-VN")}</td>
                            <td className="p-3 text-sm">
                              {voucher.use_date ? new Date(voucher.use_date).toLocaleString("vi-VN") : "-"}
                            </td>
                            <td className="p-3 text-sm">{voucher.price}</td>
                            <td className="p-3">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold status-badge ${
                                  voucher.status === "active"
                                    ? "bg-gradient-to-r from-green-100 to-green-50 text-green-800 ring-green-200"
                                    : voucher.status === "used"
                                      ? "bg-gradient-to-r from-blue-100 to-blue-50 text-blue-800 ring-blue-200"
                                      : "bg-gradient-to-r from-red-100 to-red-50 text-red-800 ring-red-200"
                                }`}
                              >
                                {voucher.status === "active"
                                  ? "Tất cả"
                                  : voucher.status === "used"
                                    ? "Đã dùng"
                                    : "Hết hạn"}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">Số lượng voucher hiển thị trên trang:</span>
                    <Select defaultValue="10">
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button size="sm" variant="outline" className="text-gray-600 bg-transparent">
                    <Download className="w-4 h-4 mr-2" />
                    Xuất file
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-2 border-t pt-4 shadow-inner bg-gradient-to-r from-gray-50/50 to-transparent -mx-6 px-6 -mb-6 pb-6">
            <Button variant="outline" onClick={onClose} className="text-gray-600 bg-white hover:bg-gray-50 shadow-sm">
              Bỏ qua
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isCreating || isUpdating}
              className="bg-gradient-to-r from-[#10b981] to-[#059669] text-white button-depth hover:from-[#059669] hover:to-[#047857]"
            >
              Lưu (F9)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <GenerateVouchersModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        batchId={batch?.id || 0}
      />
    </>
  )
}
