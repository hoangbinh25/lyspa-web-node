"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useGenerateVouchers } from "@/queries/promotion"
import { toast } from "sonner"
import { X, HelpCircle, Hash, AlignLeft } from "lucide-react"

interface GenerateVouchersModalProps {
  isOpen: boolean
  onClose: () => void
  batchId: number
}

export function GenerateVouchersModal({ isOpen, onClose, batchId }: GenerateVouchersModalProps) {
  const [formData, setFormData] = useState({
    quantity: 0,
    code_length: 10,
    prefix: "",
    suffix: "",
  })

  const { mutate: generateVouchers, isPending } = useGenerateVouchers()

  const handleSubmit = () => {
    if (!formData.quantity || formData.quantity <= 0) {
      toast.error("Vui lòng nhập số lượng voucher hợp lệ")
      return
    }

    generateVouchers(
      {
        batch_id: batchId,
        quantity: formData.quantity,
        code_length: formData.code_length,
        prefix: formData.prefix,
        suffix: formData.suffix,
      },
      {
        onSuccess: () => {
          toast.success("Tạo danh sách voucher thành công")
          onClose()
          setFormData({
            quantity: 0,
            code_length: 10,
            prefix: "",
            suffix: "",
          })
        },
        onError: () => {
          toast.error("Tạo danh sách voucher thất bại")
        },
      },
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent showCloseButton={false} className="max-w-lg rounded-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold text-gray-900">Thêm danh sách voucher</DialogTitle>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg p-2 transition-all duration-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="quantity" className="flex items-center space-x-2 text-sm font-semibold text-gray-700">
                <Hash className="w-4 h-4" />
                <span>Số lượng voucher</span>
              </Label>
              <HelpCircle className="w-4 h-4 text-gray-400 cursor-help" title="Số lượng mã voucher cần tạo" />
            </div>
            <Input
              id="quantity"
              type="number"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
              placeholder="0"
              className="text-right text-2xl font-bold rounded-xl border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="code_length" className="flex items-center space-x-2 text-sm font-semibold text-gray-700">
                <AlignLeft className="w-4 h-4" />
                <span>Độ dài mã voucher</span>
              </Label>
              <HelpCircle className="w-4 h-4 text-gray-400 cursor-help" title="Số ký tự của mã voucher" />
            </div>
            <Input
              id="code_length"
              type="number"
              value={formData.code_length}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  code_length: Number(e.target.value),
                })
              }
              placeholder="10"
              className="rounded-xl border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="prefix" className="text-sm font-semibold text-gray-700">
                Ký tự bắt đầu
              </Label>
              <HelpCircle className="w-4 h-4 text-gray-400 cursor-help" title="Tiền tố cho mã voucher" />
            </div>
            <Input
              id="prefix"
              value={formData.prefix}
              onChange={(e) => setFormData({ ...formData, prefix: e.target.value })}
              placeholder="VD: SALE"
              className="rounded-xl border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="suffix" className="text-sm font-semibold text-gray-700">
                Ký tự kết thúc
              </Label>
              <HelpCircle className="w-4 h-4 text-gray-400 cursor-help" title="Hậu tố cho mã voucher" />
            </div>
            <Input
              id="suffix"
              value={formData.suffix}
              onChange={(e) => setFormData({ ...formData, suffix: e.target.value })}
              placeholder="VD: 2025"
              className="rounded-xl border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
          <Button
            variant="outline"
            onClick={onClose}
            className="rounded-xl px-6 border-gray-300 hover:bg-gray-50 bg-transparent"
          >
            Bỏ qua
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isPending}
            className="bg-gradient-to-r from-[#10b981] to-[#059669] text-white shadow-lg hover:shadow-xl hover:from-[#059669] hover:to-[#047857] transition-all duration-200 rounded-xl px-6"
          >
            Lưu
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
