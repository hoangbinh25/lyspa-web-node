"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { X, CreditCard, Edit, Save, FileText } from "lucide-react";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { queryClient } from "@/queries";

interface PurchasedCard {
  id: string;
  name: string;
  type?: string;
  expiry?: string;
  sellingPrice: number;
  value?: number;
  cardCode?: string;
}

interface PurchasedCardsInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  purchasedCards: PurchasedCard[];
}

export function PurchasedCardsInfoModal({
  isOpen,
  onClose,
  purchasedCards,
}: PurchasedCardsInfoModalProps) {
  const [editingCard, setEditingCard] = useState<string | null>(null);

  const cards = purchasedCards;

  if (!isOpen) return null;

  const handleEdit = (cardId: string) => {
    setEditingCard(cardId);
  };

  const handleSave = (cardId: string) => {
    setEditingCard(null);
    // Handle save logic here
  };

  const handleSaveAndClose = () => {
    queryClient.invalidateQueries({ queryKey: ["customer-vouchers"] });
    // Handle save all changes
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">
                Thông tin thẻ vừa mua
              </h2>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 text-white hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Cards Grid */}
          {cards.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {cards.map((card) => (
                <div
                  key={card.id}
                  className="border border-gray-200 rounded-lg overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="bg-blue-50 border-b border-blue-200 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-[#4a90e2] text-sm">
                        {card.name}
                      </h3>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          editingCard === card.id
                            ? handleSave(card.id)
                            : handleEdit(card.id)
                        }
                        className="h-8 w-8 p-0 text-[#4a90e2] hover:bg-blue-100"
                      >
                        {editingCard === card.id ? (
                          <Save className="w-4 h-4" />
                        ) : (
                          <Edit className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Loại thẻ</span>
                        <div className="font-medium text-gray-900">
                          {card.type || "Thẻ dịch vụ"}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-600">Số lượng</span>
                        <div className="font-medium text-gray-900">
                          {typeof card.value === "number" ? card.value : "-"}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Ngày hết hạn</span>
                        <div className="font-medium text-gray-900">
                          {card.expiry || "-"}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-600">HSD</span>
                        <div className="font-medium text-gray-900">-</div>
                      </div>
                    </div>

                    <div className="text-sm">
                      <span className="text-gray-600">Giá bán</span>
                      <div className="font-semibold text-[#4a90e2] text-lg">
                        {formatCurrencyVND(card.sellingPrice)}
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded p-2 text-sm">
                      <span className="text-gray-600">Mã thẻ: </span>
                      <span className="font-mono font-medium">
                        {card.cardCode || "-"}
                      </span>
                    </div>

                    {/* Edit Button */}
                    <div className="pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(card.id)}
                        className="w-full border-orange-300 text-orange-600 hover:bg-orange-50"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Sửa
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <CreditCard className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-sm">Chưa có thẻ đã mua</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
          {/* <Button
            type="button"
            className="bg-blue-500 hover:bg-blue-600 text-white px-6"
          >
            <FileText className="w-4 h-4 mr-2" />
            Lưu thông tin
          </Button> */}
          <Button
            type="button"
            onClick={handleSaveAndClose}
            className="bg-gray-500 hover:bg-gray-600 text-white px-6"
          >
            <X className="w-4 h-4 mr-2" />
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
