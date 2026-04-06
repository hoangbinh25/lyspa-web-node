"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { X, CreditCard } from "lucide-react";
import { useGetUsedVouchers } from "@/queries/voucher";
import { useOrderForm } from "@/contexts/order-form-context";
import { CardType, CardTypeOptions } from "@/lib/types/voucher";
import { getDateTime } from "@/lib/utils/time";
import { NumberInput } from "../ui/number-input";
import { formatCurrencyVND } from "@/lib/utils/currency";

interface ServiceCard {
  id: string;
  name: string;
  type: string;
  expiry: string;
  spent: number;
  remaining: number;
  cardCode: string;
}

interface ServiceCardSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (selectedCards: ServiceCard[], cardValue: number) => void;
}

export function ServiceCardSelectionModal({
  isOpen,
  onClose,
  onSave,
}: ServiceCardSelectionModalProps) {
  const [cardValue, setCardValue] = useState<number>(0);
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const { state, orderPatch, addVoucher, voucherInforPatch } = useOrderForm();

  const { data: moneyCards } = useGetUsedVouchers({
    customer_id: state.customer.id,
    page_size: 20,
    type: CardType.ByAmount,
  }, { enabled: !!state.customer.id });

  const availableCards = useMemo(
    () => moneyCards?.pages?.flatMap((page) => page.items) || [],
    [moneyCards],
  );
  const sortedAvailableCards = useMemo(
    () =>
      [...availableCards].sort((left, right) => {
        const leftExpire = left?.expire_at
          ? new Date(left.expire_at).getTime()
          : Number.POSITIVE_INFINITY;
        const rightExpire = right?.expire_at
          ? new Date(right.expire_at).getTime()
          : Number.POSITIVE_INFINITY;
        if (leftExpire !== rightExpire) {
          return leftExpire - rightExpire;
        }
        return (left?.id || 0) - (right?.id || 0);
      }),
    [availableCards],
  );
  const payableTotal = Math.max(state.order.grand_total || 0, 0);

  const resolveUsedAmount = (card: (typeof availableCards)[number]) => {
    const initialBalance = Number(card?.initial_balance || 0);
    const remainingBalance = Number(card?.remaining_balance || 0);
    const initialUsedAmount = Number(card?.initial_used_amount || 0);

    if (initialBalance > 0) {
      return Math.max(initialBalance - remainingBalance, 0);
    }

    return Math.max(initialUsedAmount, 0);
  };

  const totalAvailable = sortedAvailableCards.reduce(
    (total, card) => total + (card?.remaining_balance || 0),
    0
  );
  const totalSelected = selectedCards.reduce(
    (total, cardId) =>
      total +
      (sortedAvailableCards.find((card) => card.id === cardId)?.remaining_balance ||
        0),
    0
  );
  const maxReducibleValue = Math.min(totalSelected, payableTotal);

  useEffect(() => {
    if (!isOpen) return;

    const selectedMoneyIds = state.voucher_infor.money
      .map((entry) => entry.customer_voucher_id)
      .filter((id): id is number => Number.isFinite(id));
    const selectedTotalFromState = selectedMoneyIds.reduce(
      (total, cardId) =>
        total +
        (sortedAvailableCards.find((card) => card.id === cardId)?.remaining_balance ||
          0),
      0,
    );
    const maxFromState = Math.min(selectedTotalFromState, payableTotal);
    const currentReduce = Math.max(state.order.money_card_reduce || 0, 0);

    setSelectedCards(selectedMoneyIds);
    setCardValue(
      selectedMoneyIds.length
        ? Math.min(currentReduce > 0 ? currentReduce : maxFromState, maxFromState)
        : 0,
    );
  }, [
    isOpen,
    payableTotal,
    state.order.money_card_reduce,
    state.voucher_infor.money,
    sortedAvailableCards,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    setCardValue((prev) => {
      if (!selectedCards.length) return 0;
      if (prev <= 0) return prev;
      return Math.min(prev, maxReducibleValue);
    });
  }, [isOpen, maxReducibleValue, selectedCards.length]);

  if (!isOpen) return null;

  const handleCardToggle = (cardId: number) => {
    setSelectedCards((prev) =>
      prev.includes(cardId)
        ? prev.filter((id) => id !== cardId)
        : [...prev, cardId]
    );
  };

  const handleSave = () => {
    const selected = sortedAvailableCards.filter((card) =>
      selectedCards.includes(card.id)
    );
    const normalizedCardValue = selected.length
      ? Math.min(Math.max(cardValue, 0), maxReducibleValue)
      : 0;
    let remainingToAllocate = normalizedCardValue;
    const allocatedEntries = selected.map((card) => {
      const amount = Math.max(
        0,
        Math.min(card?.remaining_balance || 0, remainingToAllocate),
      );
      remainingToAllocate = Math.max(0, remainingToAllocate - amount);
      return { card, amount };
    });

    orderPatch({ money_card_reduce: normalizedCardValue });

    voucherInforPatch({
      money: allocatedEntries.map(({ card, amount }) => ({
        customer_voucher_id: card.id,
        row_version: card.row_version ?? card.rowVersion,
        voucher_id: card.voucher_id,
        voucher_name: card.voucher_name,
        voucher_code: card.code ?? undefined,
        ...(amount > 0 ? { amount } : {}),
      })),
    });

    addVoucher(
      selected.map((card) => ({
        voucher_id: card.voucher_id,
        customer_voucher_id: card.id,
        row_version: card.row_version ?? card.rowVersion,
        detail: card,
      }))
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">
                Chọn thẻ tiền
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
          {/* Card Value Input */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nhập số tiền trừ thẻ
                </label>
                <div className="relative">
                  <NumberInput value={cardValue} onChange={setCardValue} isMoney />
                </div>
                <p className="text-xs text-red-600 mt-1">
                  (để trống là sử dụng toàn bộ tiền đang có trong thẻ)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tổng số tiền trong thẻ hiện có
                </label>
                <div className="text-lg font-semibold text-[#4a90e2]">
                  {formatCurrencyVND(totalAvailable)}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tổng số tiền trong thẻ đang chọn
                </label>
                <div className="text-lg font-semibold text-[#4a90e2]">
                  {formatCurrencyVND(totalSelected)}
                </div>
              </div>
            </div>
          </div>

          {/* Warning Message */}
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <p className="text-sm text-orange-700">
              *Lưu ý: thứ tự trừ tiền vào thẻ được ưu tiên cho thẻ có ngày hết
              hạn gần nhất trước.
            </p>
          </div>

          {/* Service Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedAvailableCards.length > 0 ? (
              sortedAvailableCards.map((card) => (
                <div
                  key={card.id}
                  className="border border-gray-200 rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-gray-900 text-sm">
                      {card.voucher_name}
                    </h3>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Loại thẻ</span>
                      <span className="font-medium">
                        {CardTypeOptions[card.type].label}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ngày hết hạn</span>
                      <span className="font-medium">
                        {getDateTime(card.expire_at, "date")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Số tiền đã dùng</span>
                      <span className="font-medium">
                        {formatCurrencyVND(resolveUsedAmount(card))}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">
                        Số tiền còn lại trong thẻ
                      </span>
                      <span className="font-medium text-[#4a90e2]">
                        {formatCurrencyVND(card?.remaining_balance)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Mã thẻ: {card.code}</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button
                      type="button"
                      variant={
                        selectedCards.includes(card.id) ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => handleCardToggle(card.id)}
                      className={`w-full ${
                        selectedCards.includes(card.id)
                          ? "bg-[#4a90e2] text-white"
                          : "border-[#4a90e2] text-[#4a90e2] hover:bg-[#4a90e2] hover:text-white"
                      }`}
                    >
                      {selectedCards.includes(card.id) ? "✓ Đã chọn" : "Chọn"}
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 space-y-6">
                <p className="text-sm text-gray-700">
                  Không có thẻ tiền khả dụng.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="px-6 bg-white"
          >
            <X className="w-4 h-4 mr-2" />
            Đóng
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white hover:from-[#3f7bc0] to-[#2563eb] px-6"
          >
            <CreditCard className="w-4 h-4 mr-2" />
            Lưu thông tin
          </Button>
        </div>
      </div>
    </div>
  );
}
