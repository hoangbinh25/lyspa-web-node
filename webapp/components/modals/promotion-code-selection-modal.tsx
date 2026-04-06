"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Tag, Calendar, X } from "lucide-react"
import { useGetPromotionList } from "@/queries/promotion"
import type { IPromotionListItem } from "@/lib/api/promotion"

interface PromotionCodeSelectionModalProps {
  isOpen: boolean
  onClose: () => void
  onApply: (promotion: IPromotionListItem) => void
}

export default function PromotionCodeSelectionModal({ isOpen, onClose, onApply }: PromotionCodeSelectionModalProps) {
  const [searchTerm, setSearchTerm] = useState("")

  const { data: promotions } = useGetPromotionList(
    {
      text_search: searchTerm,
      is_active: true,
    },
    {
      enabled: isOpen,
    },
  )

  const promotionsData = promotions?.pages?.flatMap((page) => page.items) || []

  const handleApply = (promotion: IPromotionListItem) => {
    onApply(promotion)
    onClose()
  }

  const handleClose = () => {
    setSearchTerm("")
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent showCloseButton={false} className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-gray-800 flex items-center gap-2">
              <Tag className="w-5 h-5 text-blue-600" />
              Chọn mã giảm giá
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={handleClose} className="h-8 w-8 p-0">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-4 flex-1 overflow-hidden">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Tìm kiếm theo mã hoặc tên chương trình..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Promotion List */}
          <div className="flex-1 overflow-y-auto space-y-3">
            {promotionsData.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Tag className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-600 font-medium">Không tìm thấy mã giảm giá nào</p>
                <p className="text-sm text-gray-500 mt-1">Thử tìm kiếm với từ khóa khác</p>
              </div>
            ) : (
              promotionsData.map((promotion) => (
                <PromotionCard key={promotion.id} promotion={promotion} onApply={() => handleApply(promotion)} />
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface PromotionCardProps {
  promotion: IPromotionListItem
  onApply: () => void
}

function PromotionCard({ promotion, onApply }: PromotionCardProps) {
  const isActive = promotion.status === "active"
  const fromDate = new Date(promotion.from_date)
  const toDate = new Date(promotion.to_date)
  const now = new Date()
  const isValid = isActive && now >= fromDate && now <= toDate

  return (
    <div
      className={`border rounded-lg p-4 transition-all ${
        isValid
          ? "border-blue-200 bg-gradient-to-r from-blue-50/50 to-indigo-50/30 hover:shadow-md hover:border-blue-300"
          : "border-gray-200 bg-gray-50 opacity-60"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          {/* Code Badge */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-md bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 text-sm font-mono font-semibold border border-blue-200">
              {promotion.code}
            </span>
            {isValid ? (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5" />
                Đang áp dụng
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-200 text-gray-600 border border-gray-300">
                Không khả dụng
              </span>
            )}
          </div>

          {/* Name */}
          <h3 className="font-semibold text-gray-900 text-base">{promotion.name}</h3>

          {/* Details */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {fromDate.toLocaleDateString("vi-VN")} - {toDate.toLocaleDateString("vi-VN")}
              </span>
            </div>
            {promotion.customer_group && (
              <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 text-xs font-medium">
                {promotion.customer_group}
              </span>
            )}
            {promotion.branch && (
              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs font-medium">
                {promotion.branch}
              </span>
            )}
          </div>

          {/* Note */}
          {promotion.note && <p className="text-sm text-gray-600 line-clamp-2">{promotion.note}</p>}
        </div>

        {/* Apply Button */}
        <Button
          onClick={onApply}
          disabled={!isValid}
          size="sm"
          className={`shrink-0 ${
            isValid
              ? "bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white"
              : "bg-gray-300 text-gray-500 cursor-not-allowed"
          }`}
        >
          Áp dụng
        </Button>
      </div>
    </div>
  )
}
