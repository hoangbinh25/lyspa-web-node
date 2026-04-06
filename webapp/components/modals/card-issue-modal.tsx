"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  X,
  Search,
  Plus,
  Check,
  ChevronDown,
  CreditCard,
  User,
  FileText,
  AlertCircle,
  Building2,
} from "lucide-react";
import { CustomerAutocomplete } from "./customer-autocomplete";
import type { IProvideVoucherBody, IUsedVoucher } from "@/lib/api/voucher";
import {
  useGetVoucherById,
  useGetVouchers,
  useProvideVoucher,
  useUpdateCustomerVoucher,
} from "@/queries/voucher";
import type { Customer } from "@/lib/api/customers";
import type { IVoucherItem } from "@/lib/api/voucher";
import { useGetBranchList } from "@/queries/branches";
import { toast } from "sonner";
import { validateColor } from "@/lib/utils/color";
import { NumberInput } from "../ui/number-input";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { DateInputPicker } from "../ui/date-input-picker";
import {
  CardType,
  formatVoucherDuration,
  getComboItemKey,
  getComboItemName,
  getComboItemTypeLabel,
  getVoucherInitialUses,
  getVoucherRemainingUses,
  type IServiceCombo,
} from "@/lib/types/voucher";
import { OwnershipStatus } from "@/lib/types/enum";

interface CardIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  card?: IUsedVoucher;
}

type IssueMode = "new" | "legacy";

const getDefaultIssuedAt = () => new Date().toISOString();

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const toNonNegativeInteger = (value: number | null | undefined, fallback = 0) => {
  const normalized = Number(value);
  if (!Number.isFinite(normalized)) {
    return Math.max(0, fallback);
  }

  return Math.max(0, Math.floor(normalized));
};

const shouldLockUsageCountFields = (
  voucher:
    | { type?: number | null; unlimited_usage?: boolean | null }
    | null
    | undefined,
  isLegacyEntry: boolean,
) =>
  voucher?.type === CardType.ByUsageCount &&
  Boolean(voucher.unlimited_usage) &&
  !isLegacyEntry;

const normalizeComboServices = (
  baseServices: IServiceCombo[] | null | undefined,
  issueMode: IssueMode,
  existingServices?: IServiceCombo[] | null,
): IServiceCombo[] => {
  const existingServiceMap = new Map(
    (existingServices || [])
      .filter((service) => typeof service.id === "number")
      .map((service) => [getComboItemKey(service), service]),
  );

  return (baseServices || []).map((service) => {
    const existingService = existingServiceMap.get(getComboItemKey(service));
    const initialQuantity = toNonNegativeInteger(
      existingService?.initial_quantity ??
      existingService?.quantity ??
      service.initial_quantity ??
      service.quantity,
      toNonNegativeInteger(service.quantity),
    );
    const remainingQuantity =
      issueMode === "legacy"
        ? clamp(
          toNonNegativeInteger(
            existingService?.remaining_quantity ??
            service.remaining_quantity ??
            existingService?.quantity ??
            service.quantity,
            initialQuantity,
          ),
          0,
          initialQuantity,
        )
        : initialQuantity;

    return {
      ...service,
      ...existingService,
      quantity: initialQuantity,
      initial_quantity: initialQuantity,
      remaining_quantity: remainingQuantity,
      unit_price: existingService?.unit_price ?? service.unit_price ?? 0,
      note: existingService?.note ?? service.note ?? "",
      item_type: existingService?.item_type ?? service.item_type,
      item_type_name: existingService?.item_type_name ?? service.item_type_name,
      item_ref_id: existingService?.item_ref_id ?? service.item_ref_id ?? service.id,
      item_name: existingService?.item_name ?? service.item_name ?? service.service_name ?? "",
      service_name: existingService?.service_name ?? service.service_name ?? "",
    };
  });
};

const summarizeComboServices = (services: IServiceCombo[] | null | undefined) => {
  const normalizedServices = services || [];
  return {
    totalServices: normalizedServices.length,
    remainingServices: normalizedServices.filter(
      (service) => (service.remaining_quantity ?? service.quantity ?? 0) > 0,
    ).length,
    totalQuantity: normalizedServices.reduce(
      (sum, service) => sum + (service.initial_quantity ?? service.quantity ?? 0),
      0,
    ),
    remainingQuantity: normalizedServices.reduce(
      (sum, service) => sum + (service.remaining_quantity ?? service.quantity ?? 0),
      0,
    ),
  };
};

const applyCreateDefaults = (
  previous: IProvideVoucherBody,
  voucher: IVoucherItem | null | undefined,
  issueMode: IssueMode,
): IProvideVoucherBody => {
  const nextState: IProvideVoucherBody = {
    ...previous,
    ownership_status:
      issueMode === "legacy"
        ? OwnershipStatus.Purchased
        : OwnershipStatus.TrialAssigned,
  };

  if (!voucher) {
    return nextState;
  }

  if (voucher.type === CardType.Combo) {
    nextState.services = normalizeComboServices(
      voucher.combo_items || voucher.services || [],
      issueMode,
      previous.services,
    );
    nextState.initial_balance = null;
    nextState.initial_used_amount = null;
    nextState.number_uses = null;
    nextState.usage_count = null;
    nextState.initial_uses = null;
    nextState.remaining_uses = null;
    nextState.remaining_balance = null;
    return nextState;
  }

  if (voucher.type === CardType.ByAmount) {
    const templateAmount = voucher.amount ?? voucher.price ?? 0;
    const initialBalance =
      typeof previous.initial_balance === "number"
        ? previous.initial_balance
        : templateAmount;
    const remainingBalance =
      issueMode === "legacy"
        ? typeof previous.remaining_balance === "number"
          ? previous.remaining_balance
          : initialBalance
        : initialBalance;

    nextState.initial_balance = initialBalance;
    nextState.initial_used_amount = issueMode === "legacy"
      ? Math.max(initialBalance - remainingBalance, 0)
      : 0;
    nextState.remaining_balance = remainingBalance;
    nextState.number_uses = null;
    nextState.usage_count = null;
    nextState.initial_uses = null;
    nextState.remaining_uses = null;
    nextState.services = null;
    return nextState;
  }

  if (voucher.type === CardType.ByUsageCount) {
    if (shouldLockUsageCountFields(voucher, issueMode === "legacy")) {
      nextState.number_uses = null;
      nextState.usage_count = null;
      nextState.initial_uses = null;
      nextState.remaining_uses = null;
      nextState.initial_balance = null;
      nextState.initial_used_amount = null;
      nextState.remaining_balance = previous.remaining_balance ?? voucher.price ?? 0;
      nextState.services = null;
      return nextState;
    }

    const templateUses = voucher.usage_count || 0;
    const totalUses =
      typeof previous.initial_uses === "number"
        ? previous.initial_uses
        : typeof previous.number_uses === "number"
          ? previous.number_uses
          : templateUses;
    const normalizedTotal = Math.max(totalUses, 0);
    const remainingUses =
      issueMode === "legacy"
        ? clamp(previous.remaining_uses ?? normalizedTotal, 0, normalizedTotal)
        : normalizedTotal;

    nextState.number_uses = normalizedTotal;
    nextState.initial_uses = normalizedTotal;
    nextState.remaining_uses = remainingUses;
    nextState.usage_count = issueMode === "legacy"
      ? Math.max(normalizedTotal - remainingUses, 0)
      : 0;
    nextState.initial_balance = null;
    nextState.initial_used_amount = null;
    nextState.remaining_balance = voucher.price ?? 0;
    nextState.services = null;
  }

  return nextState;
};

const buildFormData = (usedCard?: IUsedVoucher): IProvideVoucherBody => {
  const totalUses =
    usedCard?.type === CardType.ByUsageCount
      ? typeof usedCard?.initial_uses === "number" ||
        typeof usedCard?.number_uses === "number" ||
        typeof usedCard?.usage_count === "number"
        ? getVoucherInitialUses(usedCard)
        : null
      : null;
  const remainingUses =
    usedCard?.type === CardType.ByUsageCount
      ? typeof usedCard?.remaining_uses === "number" || totalUses !== null
        ? getVoucherRemainingUses(usedCard)
        : null
      : null;
  const usedUses =
    usedCard?.type === CardType.ByUsageCount
      ? totalUses !== null && remainingUses !== null
        ? Math.max(totalUses - remainingUses, 0)
        : 0
      : null;
  const initialBalance =
    usedCard?.type === CardType.ByAmount
      ? typeof usedCard?.initial_balance === "number"
        ? usedCard.initial_balance
        : typeof usedCard?.remaining_balance === "number"
          ? usedCard.remaining_balance + (usedCard.initial_used_amount ?? 0)
          : (usedCard?.sale_price ?? usedCard?.price ?? 0)
      : null;
  const remainingBalance =
    usedCard?.type === CardType.ByAmount
      ? typeof usedCard?.remaining_balance === "number"
        ? usedCard.remaining_balance
        : initialBalance
      : null;
  const initialUsedAmount =
    usedCard?.type === CardType.ByAmount
      ? typeof usedCard?.initial_used_amount === "number"
        ? usedCard.initial_used_amount
        : initialBalance !== null && remainingBalance !== null
          ? Math.max(initialBalance - remainingBalance, 0)
          : 0
      : null;
  const comboServices =
    usedCard?.type === CardType.Combo
      ? normalizeComboServices(
        usedCard.combo_items || usedCard.services || [],
        "legacy",
      )
      : null;

  return {
    customer_ids: usedCard ? [Number(usedCard.customer_id || 0)] : [],
    voucher_id: usedCard ? usedCard.voucher_id || 0 : 0,
    branch_id:
      typeof usedCard?.branch_id === "number" ? Number(usedCard.branch_id) : null,
    ownership_status:
      usedCard?.ownership_status ?? OwnershipStatus.TrialAssigned,
    card_function_description:
      usedCard?.card_function_description || usedCard?.description || "",
    description: usedCard?.description || "",
    number_uses: totalUses,
    usage_count: usedUses,
    initial_uses: totalUses,
    remaining_uses: remainingUses,
    price: usedCard?.sale_price ?? usedCard?.price ?? 0,
    sale_price: usedCard?.sale_price ?? usedCard?.price ?? 0,
    initial_balance: initialBalance,
    initial_used_amount: initialUsedAmount,
    remaining_balance: remainingBalance,
    issued_at: usedCard?.issued_at || getDefaultIssuedAt(),
    expire_at: usedCard?.expire_at || null,
    services: comboServices,
  };
};

export function CardIssueModal({ isOpen, onClose, card }: CardIssueModalProps) {
  const isUpdate = Boolean(card);
  const [issueMode, setIssueMode] = useState<IssueMode>("new");
  const [customerName, setCustomerName] = useState<string>("");
  const [formData, setFormData] = useState<IProvideVoucherBody>(() =>
    buildFormData(card)
  );
  const [selectedCustomers, setSelectedCustomers] = useState<Customer[]>([]);
  const [selectedCard, setSelectedCard] = useState<IVoucherItem | null>(null);
  const [showCardSelection, setShowCardSelection] = useState(false);
  const [cardSearchQuery, setCardSearchQuery] = useState("");

  const { data: vouchersData } = useGetVouchers({
    text_search: cardSearchQuery,
    page_size: 20,
  });

  const availableCards =
    vouchersData?.pages.flatMap((page) => page.items) || [];

  const selectedCardId = isUpdate
    ? card?.voucher_id || 0
    : selectedCard?.id || 0;
  const { data: selectedCardDetail } = useGetVoucherById(selectedCardId);

  const { data: branches } = useGetBranchList({});
  const branchPages = (branches?.pages ?? []) as Array<{
    items: Array<{ id: number; branch_name?: string; branchName?: string }>;
  }>;
  const branchesData = branchPages
    .flatMap((page) => page.items)
    .map((branch) => ({
      id: branch.id,
      branch_name: branch.branch_name ?? branch.branchName ?? "",
    }));

  const { mutate: provideVoucher, isPending: isProviding } =
    useProvideVoucher();
  const { mutate: updateCustomerVoucher, isPending: isUpdating } =
    useUpdateCustomerVoucher();

  useEffect(() => {
    if (!isOpen) return;
    setFormData(buildFormData(card));
    setIssueMode(
      card?.ownership_status === OwnershipStatus.Purchased ? "legacy" : "new",
    );
    setCustomerName("");
    setSelectedCustomers([]);
    setSelectedCard(null);
    setCardSearchQuery("");
    setShowCardSelection(false);
  }, [card, isOpen]);

  useEffect(() => {
    if (isUpdate) return;
    if (!branchesData.length) return;
    setFormData((prev) =>
      prev.branch_id ? prev : { ...prev, branch_id: branchesData[0].id }
    );
  }, [branchesData, isUpdate]);

  useEffect(() => {
    if (!selectedCardDetail) return;
    setSelectedCard(selectedCardDetail);
    if (isUpdate) return;
    setFormData((prev) => applyCreateDefaults(prev, selectedCardDetail, issueMode));
  }, [isUpdate, issueMode, selectedCardDetail]);

  if (!isOpen) return null;

  const handleCustomerChange = (value: string, customer?: Customer) => {
    setCustomerName(value);
    if (customer && !selectedCustomers.find((c) => c.id === customer.id)) {
      const newCustomers = [...selectedCustomers, customer];
      setSelectedCustomers(newCustomers);
      setFormData((prev) => ({
        ...prev,
        customer_ids: newCustomers.map((c) => Number(c.id)),
      }));
      setCustomerName("");
    }
  };

  const removeCustomer = (customerId: string) => {
    const newCustomers = selectedCustomers.filter((c) => c.id !== customerId);
    setSelectedCustomers(newCustomers);
    setFormData((prev) => ({
      ...prev,
      customer_ids: newCustomers.map((c) => Number(c.id)),
    }));
  };

  const handleCardSelect = (card: IVoucherItem) => {
    setSelectedCard(card);
    setFormData((prev) =>
      applyCreateDefaults(
        {
          ...prev,
          voucher_id: card.id,
          price: card.price,
          sale_price: card.price,
          card_function_description: card.description || "",
        },
        card,
        issueMode,
      ),
    );
    setShowCardSelection(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUpdate && !selectedCustomers.length) {
      toast("Vui lòng chọn khách hàng.", {
        duration: 3000,
        icon: <AlertCircle className="w-4 h-4" />,
      });
      return;
    }
    if (!formData.voucher_id) {
      toast("Vui lòng chọn loại thẻ.", {
        duration: 3000,
        icon: <AlertCircle className="w-4 h-4" />,
      });
      return;
    }
    if (!formData.issued_at) {
      toast("Vui lòng chọn ngày cấp.", {
        duration: 3000,
        icon: <AlertCircle className="w-4 h-4" />,
      });
      return;
    }
    if (isUpdate && !card?.id) {
      toast("Thẻ của khách hàng không tồn tại.", {
        duration: 3000,
        icon: <AlertCircle className="w-4 h-4" />,
      });
      return;
    }

    const isUsageCard = cardTypeValue === CardType.ByUsageCount;
    const isAmountCard = cardTypeValue === CardType.ByAmount;
    const isComboCard = cardTypeValue === CardType.Combo;
    const isLegacyEntry = isUpdate || issueMode === "legacy";
    const isUnlimitedUsageCard =
      isUsageCard &&
      shouldLockUsageCountFields(
        selectedCard ?? selectedCardDetail ?? card,
        isLegacyEntry,
      );

    const totalUses = isUsageCard
      ? typeof formData.initial_uses === "number"
        ? formData.initial_uses
        : typeof formData.number_uses === "number"
          ? formData.number_uses
          : null
      : null;
    const remainingUses = isUsageCard
      ? typeof formData.remaining_uses === "number"
        ? formData.remaining_uses
        : totalUses
      : null;
    const usedUses =
      isUsageCard && totalUses !== null && remainingUses !== null
        ? totalUses - remainingUses
        : null;

    if (!isUnlimitedUsageCard && isUsageCard) {
      if (totalUses === null || totalUses < 0) {
        toast("Vui lòng nhập tổng số buổi hợp lệ.", {
          duration: 3000,
          icon: <AlertCircle className="w-4 h-4" />,
        });
        return;
      }

      if (
        remainingUses === null ||
        remainingUses < 0 ||
        remainingUses > totalUses
      ) {
        toast("Số buổi còn lại không hợp lệ.", {
          duration: 3000,
          icon: <AlertCircle className="w-4 h-4" />,
        });
        return;
      }
    }

    const initialBalance = isAmountCard
      ? Number(
        formData.initial_balance ??
        selectedCard?.amount ??
        selectedCard?.price ??
        formData.price ??
        0,
      )
      : null;
    const remainingBalance = isAmountCard
      ? Number(formData.remaining_balance ?? initialBalance ?? 0)
      : null;
    const usedAmount =
      isAmountCard && initialBalance !== null && remainingBalance !== null
        ? initialBalance - remainingBalance
        : null;
    const comboServices = isComboCard
      ? normalizeComboServices(
        formData.services || [],
        isLegacyEntry ? "legacy" : "new",
      )
      : null;

    if (isAmountCard) {
      if (initialBalance === null || initialBalance < 0) {
        toast("Giá trị ban đầu của thẻ không hợp lệ.", {
          duration: 3000,
          icon: <AlertCircle className="w-4 h-4" />,
        });
        return;
      }

      if (
        remainingBalance === null ||
        remainingBalance < 0 ||
        remainingBalance > initialBalance
      ) {
        toast("Số tiền còn lại không hợp lệ.", {
          duration: 3000,
          icon: <AlertCircle className="w-4 h-4" />,
        });
        return;
      }
    }

    if (isComboCard) {
      if (!comboServices?.length) {
        toast("Thẻ combo phải có ít nhất một hạng mục.", {
          duration: 3000,
          icon: <AlertCircle className="w-4 h-4" />,
        });
        return;
      }

      const invalidService = comboServices.find((service) => {
        const initialQuantity = service.initial_quantity ?? service.quantity ?? 0;
        const remainingQuantity =
          service.remaining_quantity ?? service.quantity ?? initialQuantity;

        return (
          initialQuantity <= 0 ||
          remainingQuantity < 0 ||
          remainingQuantity > initialQuantity
        );
      });

      if (invalidService) {
        toast(
          `Quyền lợi của hạng mục "${getComboItemName(invalidService)}" không hợp lệ.`,
          {
            duration: 3000,
            icon: <AlertCircle className="w-4 h-4" />,
          },
        );
        return;
      }
    }

    const payload: IProvideVoucherBody = {
      customer_ids: isUpdate
        ? [Number(card?.customer_id || 0)]
        : selectedCustomers.map((customer) => Number(customer.id)),
      voucher_id: Number(formData.voucher_id || 0),
      branch_id:
        typeof formData.branch_id === "number" ? formData.branch_id : null,
      ownership_status: isUpdate
        ? card?.ownership_status
        : issueMode === "legacy"
          ? OwnershipStatus.Purchased
          : OwnershipStatus.TrialAssigned,
      initial_uses:
        isUsageCard && !isUnlimitedUsageCard ? totalUses : null,
      remaining_uses:
        isUsageCard && !isUnlimitedUsageCard
          ? (isLegacyEntry ? remainingUses : totalUses)
          : null,
      price: formData.price,
      sale_price: formData.price,
      initial_balance: isAmountCard ? initialBalance : null,
      initial_used_amount: isAmountCard ? (isLegacyEntry ? usedAmount : 0) : null,
      remaining_balance:
        isAmountCard
          ? isLegacyEntry
            ? remainingBalance
            : initialBalance
          : null,
      services: isComboCard ? comboServices : null,
      expire_at: formData.expire_at || null,
      issued_at: formData.issued_at,
      description: formData.description || "",
      card_function_description: formData.card_function_description || "",
    };

    const mutationHandlers = {
      onSuccess: () => {
        toast(isUpdate ? "Cập nhật thẻ thành công!" : "Cấp thẻ thành công!", {
          duration: 3000,
          icon: <Check />,
        });
        onClose();
      },
      onError: (error: unknown) => {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        console.error(error);
        toast(
          errorMessage ||
          (isUpdate ? "Cập nhật thẻ thất bại!" : "Cấp thẻ thất bại!"),
          {
            duration: 3000,
            icon: <X />,
          },
        );
      },
    };

    if (isUpdate) {
      const updateBody = (({
        customer_ids: _customerIds,
        voucher_id: _voucherId,
        ...rest
      }: IProvideVoucherBody) => rest)(payload);
      updateCustomerVoucher(
        {
          id: card!.id,
          body: {
            ...updateBody,
            row_version: card?.row_version ?? card?.rowVersion,
          },
        },
        mutationHandlers,
      );
      return;
    }

    provideVoucher(payload, mutationHandlers);
  };

  const getCardTypeDisplay = (type: number) => {
    switch (type) {
      case 0:
        return "Thẻ số lần";
      case 1:
        return "Thẻ tiền";
      case 2:
        return "Thẻ combo";
      default:
        return "Không xác định";
    }
  };

  const hasSelectedCard = Boolean(selectedCard || card);
  const hasCustomerSelection = isUpdate
    ? Boolean(card?.customer_id)
    : selectedCustomers.length > 0;
  const cardTypeValue = selectedCard?.type ?? card?.type;
  const isLegacyEntry = isUpdate || issueMode === "legacy";
  const isComboCard = cardTypeValue === CardType.Combo;
  const cardTypeLabel =
    typeof cardTypeValue === "number" ? getCardTypeDisplay(cardTypeValue) : "";
  const isUnlimitedUsageCard =
    cardTypeValue === CardType.ByUsageCount &&
    shouldLockUsageCountFields(
      selectedCard ?? selectedCardDetail ?? card,
      isLegacyEntry,
    );
  const totalUses = formData.initial_uses ?? formData.number_uses ?? 0;
  const remainingUses = formData.remaining_uses ?? totalUses;
  const usedUses = Math.max(0, totalUses - remainingUses);
  const initialBalance =
    formData.initial_balance ??
    selectedCard?.amount ??
    selectedCard?.price ??
    formData.price ??
    0;
  const remainingBalance =
    formData.remaining_balance ??
    initialBalance;
  const usedAmount = Math.max(0, initialBalance - remainingBalance);
  const comboSummary = summarizeComboServices(formData.services);
  const isSubmitDisabled =
    isProviding || isUpdating || !hasSelectedCard || !hasCustomerSelection;
  const isSubmitting = isProviding || isUpdating;
  const compactFieldClass = "h-9 w-full text-sm";
  const compactInputClass =
    "h-9 w-full border-gray-300 text-sm focus:border-blue-500 focus:ring-blue-500";
  const compactSelectClass =
    "h-9 w-full appearance-none rounded-lg border border-gray-300 bg-white pl-3 pr-10 text-sm font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none";
  const compactPickerClass =
    "h-9 w-full bg-white border-gray-300 text-sm pr-9 no-spinner focus:border-blue-500 focus:ring-blue-500";
  const compactReadonlyFieldClass =
    "flex h-9 w-full items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-gray-900";
  const sectionCardClass =
    "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm";
  const sectionHeaderClass =
    "border-b border-slate-200 bg-slate-50/90 px-3.5 py-2.5";
  const sectionIconClass =
    "flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white";
  const detailTileClass =
    "rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm md:p-4">
      <div className="flex h-[min(760px,calc(100vh-1.5rem))] w-full max-w-[1080px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-blue-500/20 bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20 shadow-lg backdrop-blur-sm">
              <CreditCard className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {isUpdate ? "Cập nhật thẻ dịch vụ" : "Cấp thẻ dịch vụ"}
              </h2>
              <p className="mt-0.5 text-[11px] text-blue-100">
                Quản lý cấp thẻ cho khách hàng
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="group h-8 w-8 rounded-lg p-0 text-white transition-all hover:bg-white/20"
          >
            <X className="w-5 h-5 group-hover:rotate-90 transition-transform" />
          </Button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-hidden flex flex-col"
        >
          <div className="flex-1 overflow-y-auto scrollbar-thin bg-slate-50 px-4 py-4">
            <div className="mx-auto grid max-w-[1048px] grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
              {/* Left Column - Customer & Card Selection */}
              <div className="space-y-2.5">
                {/* Customer Section */}
                <div className={sectionCardClass}>
                  <div className={sectionHeaderClass}>
                    <div className="flex items-center gap-2">
                      <div className={sectionIconClass}>
                        <User className="h-3.5 w-3.5 text-blue-600" />
                      </div>
                      <h3 className="text-sm font-bold text-gray-900">
                        Khách hàng <span className="text-red-500">*</span>
                      </h3>
                    </div>
                  </div>

                  <div className="space-y-2.5 p-3">
                    {isUpdate ? (
                      <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
                        <div className="text-xs text-gray-600">
                          Khách hàng đã chọn
                        </div>
                        <div className="font-semibold text-sm text-gray-900 mt-1">
                          {card?.customer_name}
                        </div>
                        <div className="text-xs text-gray-600 mt-0.5">
                          ID: {card?.customer_id}
                          {card?.code ? ` • Mã thẻ: ${card.code}` : ""}
                        </div>
                      </div>
                    ) : (
                      <>
                        <CustomerAutocomplete
                          value={customerName}
                          onChange={handleCustomerChange}
                          placeholder="Tìm theo tên, email hoặc SĐT"
                          className={compactInputClass}
                        />

                        {selectedCustomers.length > 0 && (
                          <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-lg bg-gray-50 p-1.5">
                            {selectedCustomers.map((customer) => (
                              <div
                                key={customer.id}
                                className="group flex items-center justify-between rounded-lg border border-blue-200 bg-white p-2.5 transition-all hover:border-blue-400"
                              >
                                <div className="flex items-center gap-2.5">
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 shadow-md">
                                    <span className="text-white font-bold text-sm">
                                      {customer.name.charAt(0)}
                                    </span>
                                  </div>
                                  <div>
                                    <div className="font-semibold text-sm text-gray-900">
                                      {customer.name}
                                    </div>
                                    <div className="text-xs text-gray-600">
                                      {customer.phone}
                                    </div>
                                  </div>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeCustomer(customer.id)}
                                  className="h-7 w-7 p-0 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-all"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Card Selection */}
                <div className={sectionCardClass}>
                  <div className={sectionHeaderClass}>
                    <div className="flex items-center gap-2">
                      <div className={sectionIconClass}>
                        <CreditCard className="h-3.5 w-3.5 text-purple-600" />
                      </div>
                      <h3 className="text-sm font-bold text-gray-900">
                        Loại thẻ <span className="text-red-500">*</span>
                      </h3>
                    </div>
                  </div>

                  <div className="space-y-2.5 p-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        if (!isUpdate) {
                          setShowCardSelection(!showCardSelection);
                        }
                      }}
                      disabled={isUpdate}
                      className={`group h-10 w-full justify-start border-2 border-dashed border-gray-300 transition-all hover:border-blue-500 hover:bg-blue-50 ${isUpdate ? "opacity-70 cursor-not-allowed" : ""
                        }`}
                    >
                      {hasSelectedCard ? (
                        <div className="flex items-center gap-2.5 w-full">
                          <div
                            className="w-4 h-4 rounded shadow-sm"
                            style={{
                              backgroundColor: validateColor(
                                selectedCard?.color_hex || "#94a3b8"
                              ),
                            }}
                          />
                          <div className="text-left flex-1">
                            <div className="font-bold text-sm text-gray-900">
                              {selectedCard?.name || card?.voucher_name}
                            </div>
                            <div className="text-xs text-gray-600">
                              {cardTypeLabel} •{" "}
                              {formatCurrencyVND(formData.price)}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Plus className="w-4 h-4 text-gray-400 group-hover:text-blue-500" />
                          <span className="text-sm font-medium text-gray-500 group-hover:text-blue-600">
                            Chọn loại thẻ
                          </span>
                        </div>
                      )}
                    </Button>

                    {!isUpdate && showCardSelection && (
                      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
                        <div className="border-b border-gray-200 bg-gray-50 p-2.5">
                          <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                            <Input
                              placeholder="Tìm kiếm thẻ..."
                              value={cardSearchQuery}
                              onChange={(e) =>
                                setCardSearchQuery(e.target.value)
                              }
                              className="h-9 border-gray-300 pl-9 text-sm focus:border-blue-500 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                        <div className="max-h-64 overflow-y-auto p-2 space-y-1.5">
                          {availableCards.map((card) => (
                            <div
                              key={card.id}
                              onClick={() => handleCardSelect(card)}
                              className="p-3 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 cursor-pointer transition-all group"
                            >
                              <div className="flex items-center gap-2.5">
                                <div
                                  className="w-4 h-4 rounded shadow-sm group-hover:shadow-md transition-shadow"
                                  style={{
                                    backgroundColor: validateColor(
                                      card.color_hex
                                    ),
                                  }}
                                />
                                <div className="flex-1">
                                  <div className="font-bold text-sm text-gray-900 group-hover:text-blue-600">
                                    {card.name}
                                  </div>
                                  <div className="text-xs text-gray-600">
                                    {getCardTypeDisplay(card.type)} •{" "}
                                    {formatCurrencyVND(card.price)}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                          {availableCards.length === 0 && (
                            <div className="text-center py-4 text-gray-500 text-xs">
                              Không tìm thấy thẻ
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Details */}
                {selectedCard && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                    <h4 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-gray-900">
                      <FileText className="w-4 h-4 text-blue-600" />
                      Chi tiết thẻ
                    </h4>

                    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                      <div className={detailTileClass}>
                        <div className="text-xs text-gray-600 mb-1">
                          Loại thẻ
                        </div>
                        <div className="font-bold text-sm text-gray-900">
                          {getCardTypeDisplay(selectedCard.type)}
                        </div>
                      </div>

                      <div className={detailTileClass}>
                        <div className="text-xs text-gray-600 mb-1">
                          Thời hạn
                        </div>
                        <div className="font-bold text-sm text-gray-900">
                          {formatVoucherDuration(
                            selectedCard?.months,
                            selectedCard?.days,
                          )}
                        </div>
                      </div>

                      {selectedCard.type === 0 && (
                        <div className={detailTileClass}>
                          <div className="text-xs text-gray-600 mb-1">
                            Tổng số lần sử dụng
                          </div>
                          <div className="font-bold text-sm text-gray-900">
                            {selectedCard.unlimited_usage
                              ? "Không giới hạn"
                              : `${getVoucherInitialUses(selectedCard)} lần`}
                          </div>
                        </div>
                      )}

                      {selectedCard.type === 1 && (
                        <div className={detailTileClass}>
                          <div className="text-xs text-gray-600 mb-1">
                            Số tiền
                          </div>
                          <div className="font-bold text-sm text-gray-900">
                            {formatCurrencyVND(selectedCard.amount)}
                          </div>
                        </div>
                      )}

                      {selectedCard.type === 2 && (
                        <div className={detailTileClass}>
                          <div className="text-xs text-gray-600 mb-1">
                            Hạng mục trong combo
                          </div>
                          <div className="font-bold text-sm text-gray-900">
                            {selectedCard.combo_items?.length ||
                              selectedCard.services?.length ||
                              0} hạng mục
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column - Card Configuration */}
              <div className="space-y-2.5">
                {/* Pricing & Dates */}
                <div className={sectionCardClass}>
                  <div className={sectionHeaderClass}>
                    <div className="flex items-center gap-2">
                      <div className={sectionIconClass}>
                        <FileText className="h-3.5 w-3.5 text-green-600" />
                      </div>
                      <h3 className="text-sm font-bold text-gray-900">
                        Thông tin cấp thẻ
                      </h3>
                    </div>
                  </div>

                  <div className="space-y-3 p-3.5">
                    {!isUpdate && (
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-gray-700">
                          Cách ghi nhận thẻ
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setIssueMode("new")}
                            className={`h-full rounded-lg border px-3 py-2 text-left transition-all ${issueMode === "new"
                                ? "border-blue-500 bg-blue-50 text-blue-700 shadow-sm"
                                : "border-gray-200 bg-white text-gray-700 hover:border-blue-300"
                              }`}
                          >
                            <div className="text-sm font-semibold">Cấp thẻ mới</div>
                            <div className="text-xs mt-1 text-current/80">
                              Thẻ bắt đầu ở trạng thái chưa sử dụng.
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIssueMode("legacy")}
                            className={`h-full rounded-lg border px-3 py-2 text-left transition-all ${issueMode === "legacy"
                                ? "border-amber-500 bg-amber-50 text-amber-700 shadow-sm"
                                : "border-gray-200 bg-white text-gray-700 hover:border-amber-300"
                              }`}
                          >
                            <div className="text-sm font-semibold">Nhập thẻ cũ</div>
                            <div className="text-xs mt-1 text-current/80">
                              {isComboCard
                                ? "Cho phép nhập quyền lợi còn lại theo từng hạng mục."
                                : "Cho phép nhập số dư hoặc số buổi còn lại."}
                            </div>
                          </button>
                        </div>
                        <div
                          className={`rounded-lg border px-3 py-2 text-xs leading-5 ${isLegacyEntry
                              ? "border-amber-100 bg-amber-50 text-amber-900"
                              : "border-blue-100 bg-blue-50 text-blue-900"
                            }`}
                        >
                          {isLegacyEntry
                            ? "Dùng mode này khi nhập thẻ đã bán hoặc đã cấp từ trước. Thẻ sẽ được đánh dấu là thẻ đã mua."
                            : "Dùng mode này để cấp mới trực tiếp từ hệ thống. Hệ thống sẽ mặc định thẻ chưa sử dụng và không tự tạo hóa đơn."}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Giá bán <span className="text-red-500">*</span>
                        </label>
                        <NumberInput
                          value={formData.price}
                          onChange={(v) =>
                            setFormData((prev) => ({ ...prev, price: v }))
                          }
                          isMoney
                          className={compactFieldClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-gray-500" />
                          Chi nhánh
                        </label>
                        <div className="relative">
                          <select
                            value={formData.branch_id ?? ""}
                            onChange={(e) =>
                              setFormData((prev) => ({
                                ...prev,
                                branch_id: e.target.value
                                  ? Number(e.target.value)
                                  : null,
                              }))
                            }
                            className={compactSelectClass}
                          >
                            <option value="">Không chọn chi nhánh</option>
                            {branchesData.map((branch) => (
                              <option key={branch.id} value={branch.id}>
                                {branch.branch_name}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Ngày cấp <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <DateInputPicker
                            placeholder="Chọn ngày cấp"
                            className="w-full"
                            inputClassName={compactPickerClass}
                            value={
                              formData.issued_at
                                ? new Date(formData.issued_at)
                                : null
                            }
                            onChange={(v) =>
                              setFormData((prev) => ({
                                ...prev,
                                issued_at: v?.toISOString() || "",
                              }))
                            }
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Ngày hết hạn
                        </label>
                        <div className="relative">
                          <DateInputPicker
                            placeholder="Chọn ngày hết hạn"
                            className="w-full"
                            inputClassName={compactPickerClass}
                            value={
                              formData.expire_at
                                ? new Date(formData.expire_at)
                                : null
                            }
                            onChange={(v) =>
                              setFormData((prev) => ({
                                ...prev,
                                expire_at: v?.toISOString() || null,
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {cardTypeValue === CardType.ByUsageCount && (
                      <>
                        {isUnlimitedUsageCard ? (
                          <div className="bg-blue-50 rounded-lg border border-blue-100 p-3 text-xs text-blue-900 leading-5">
                            Thẻ này được cấu hình không giới hạn số buổi. Hệ
                            thống sẽ không lưu tổng buổi hay buổi còn lại.
                          </div>
                        ) : (
                          <div
                            className={`grid gap-2.5 ${isLegacyEntry ? "grid-cols-3" : "grid-cols-2"}`}
                          >
                            <div>
                              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                                Tổng số buổi
                              </label>
                              <Input
                                type="number"
                                value={formData.initial_uses ?? 0}
                                onChange={(e) => {
                                  const nextTotal = e.target.value
                                    ? Number(e.target.value)
                                    : null;
                                  setFormData((prev) => ({
                                    ...prev,
                                    initial_uses: nextTotal,
                                    number_uses: nextTotal,
                                    remaining_uses:
                                      nextTotal === null
                                        ? null
                                        : Math.min(
                                          prev.remaining_uses ?? nextTotal,
                                          nextTotal,
                                        ),
                                  }));
                                }}
                                className={compactInputClass}
                                min={0}
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                                Số buổi còn lại
                              </label>
                              {isLegacyEntry ? (
                                <Input
                                  type="number"
                                  value={formData.remaining_uses ?? 0}
                                  onChange={(e) =>
                                    setFormData((prev) => ({
                                      ...prev,
                                      remaining_uses: e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                    }))
                                  }
                                  className={compactInputClass}
                                  min={0}
                                  max={formData.initial_uses ?? undefined}
                                />
                              ) : (
                                <div className={compactReadonlyFieldClass}>
                                  {remainingUses} buổi
                                </div>
                              )}
                            </div>

                            {isLegacyEntry && (
                              <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                                  Đã dùng
                                </label>
                                <div className={compactReadonlyFieldClass}>
                                  {usedUses} buổi
                                </div>
                                <div className="text-[11px] text-gray-500 mt-1">
                                  Hệ thống tự tính từ tổng buổi và buổi còn lại.
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        <p className="text-xs text-red-500 font-medium">
                          * Ghi nhận tại đây không tạo hóa đơn hay doanh thu.
                        </p>
                      </>
                    )}

                    {cardTypeValue === CardType.ByAmount && (
                      <div className="space-y-3">
                        <div
                          className={`grid gap-2.5 ${isLegacyEntry ? "grid-cols-2" : "grid-cols-1"}`}
                        >
                          <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1.5">
                              Giá trị ban đầu trong thẻ
                            </label>
                            <NumberInput
                              value={initialBalance}
                              onChange={(value) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  initial_balance: value,
                                }))
                              }
                              isMoney
                              className={compactFieldClass}
                            />
                          </div>

                          {isLegacyEntry && (
                            <div>
                              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                                Số tiền còn lại
                              </label>
                              <NumberInput
                                value={remainingBalance}
                              onChange={(value) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  remaining_balance: value,
                                }))
                              }
                              isMoney
                              className={compactFieldClass}
                            />
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                            <div className="text-xs font-bold text-gray-700 mb-1.5">
                              {isLegacyEntry ? "Số tiền đã dùng" : "Số tiền còn lại"}
                            </div>
                            <div className="text-sm font-bold text-gray-900">
                              {formatCurrencyVND(
                                isLegacyEntry ? usedAmount : initialBalance,
                              )}
                            </div>
                            <div className="text-[11px] text-gray-500 mt-1">
                              {isLegacyEntry
                                ? "Hệ thống tự tính từ giá trị ban đầu và số tiền còn lại."
                                : "Với thẻ cấp mới, toàn bộ giá trị ban đầu sẽ là số dư hiện tại của thẻ."}
                            </div>
                          </div>

                          <div className="rounded-lg border border-amber-100 bg-amber-50 p-2.5">
                            <div className="text-xs font-bold text-gray-700 mb-1.5">
                              Giá trị thẻ mẫu
                            </div>
                            <div className="text-sm font-bold text-gray-900">
                              {formatCurrencyVND(selectedCard?.amount ?? 0)}
                            </div>
                            <div className="text-[11px] text-gray-600 mt-1">
                              Giá trị này lấy từ mẫu thẻ, còn dữ liệu ở trên là
                              trạng thái thực tế của thẻ đã cấp.
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {cardTypeValue === CardType.Combo && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-xs font-bold text-gray-700">
                            Quyền lợi trong combo
                          </div>
                          <div className="text-[11px] text-gray-500">
                            {comboSummary.remainingServices}/{comboSummary.totalServices} hạng mục còn quyền lợi
                            {" • "}
                            {comboSummary.remainingQuantity}/{comboSummary.totalQuantity} đơn vị
                          </div>
                        </div>
                        <div className="overflow-hidden rounded-lg border border-gray-200">
                          {(formData.services || []).length > 0 ? (
                            <div className="divide-y divide-gray-200">
                              {(formData.services || []).map((service, index) => {
                                const initialQuantity =
                                  service.initial_quantity ?? service.quantity ?? 0;
                                const remainingQuantity =
                                  service.remaining_quantity ?? service.quantity ?? initialQuantity;

                                return (
                                  <div
                                    key={`${getComboItemKey(service)}-${index}`}
                                    className="grid grid-cols-[minmax(0,1.5fr)_120px_120px] items-center gap-2.5 bg-white px-3 py-2.5"
                                  >
                                    <div className="min-w-0">
                                      <div className="text-sm font-semibold text-gray-900 truncate">
                                        {getComboItemName(service)}
                                      </div>
                                      <div className="text-[11px] text-blue-600 truncate">
                                        {getComboItemTypeLabel(service)}
                                      </div>
                                      {service.note && (
                                        <div className="text-[11px] text-gray-500 truncate">
                                          {service.note}
                                        </div>
                                      )}
                                    </div>

                                    <div>
                                      <div className="text-[11px] font-bold text-gray-600 mb-1.5">
                                        Tổng số lượng
                                      </div>
                                      {isLegacyEntry ? (
                                        <Input
                                          type="number"
                                          min={0}
                                          value={initialQuantity}
                                          onChange={(e) => {
                                            const nextInitialQuantity = toNonNegativeInteger(
                                              e.target.value ? Number(e.target.value) : 0,
                                            );
                                            setFormData((prev) => ({
                                              ...prev,
                                              services: (prev.services || []).map((item, itemIndex) =>
                                                itemIndex !== index
                                                  ? item
                                                  : {
                                                    ...item,
                                                    quantity: nextInitialQuantity,
                                                    initial_quantity: nextInitialQuantity,
                                                    remaining_quantity: clamp(
                                                      toNonNegativeInteger(
                                                        item.remaining_quantity ??
                                                        item.quantity ??
                                                        nextInitialQuantity,
                                                        nextInitialQuantity,
                                                      ),
                                                      0,
                                                      nextInitialQuantity,
                                                    ),
                                                  },
                                              ),
                                            }));
                                          }}
                                          className={compactInputClass}
                                        />
                                      ) : (
                                        <div className={compactReadonlyFieldClass}>
                                          {initialQuantity} đơn vị
                                        </div>
                                      )}
                                    </div>

                                    <div>
                                      <div className="text-[11px] font-bold text-gray-600 mb-1.5">
                                        Số lượng còn lại
                                      </div>
                                      {isLegacyEntry ? (
                                        <Input
                                          type="number"
                                          min={0}
                                          max={initialQuantity}
                                          value={remainingQuantity}
                                          onChange={(e) => {
                                            const nextRemainingQuantity = clamp(
                                              toNonNegativeInteger(
                                                e.target.value ? Number(e.target.value) : 0,
                                              ),
                                              0,
                                              initialQuantity,
                                            );
                                            setFormData((prev) => ({
                                              ...prev,
                                              services: (prev.services || []).map((item, itemIndex) =>
                                                itemIndex !== index
                                                  ? item
                                                  : {
                                                    ...item,
                                                    remaining_quantity: nextRemainingQuantity,
                                                  },
                                              ),
                                            }));
                                          }}
                                          className={compactInputClass}
                                        />
                                      ) : (
                                        <div className={compactReadonlyFieldClass}>
                                          {remainingQuantity} đơn vị
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="p-3 text-xs text-gray-500">
                              Chưa có hạng mục nào trong combo
                            </div>
                          )}
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-700">
                          {isLegacyEntry
                            ? "Nhập tổng số lượng và số lượng còn lại cho từng hạng mục của thẻ combo cũ. Hệ thống sẽ lưu trạng thái này theo chính thẻ đã cấp."
                            : "Thẻ combo cấp mới lấy số lượng còn lại đúng bằng quyền lợi gốc của từng hạng mục trong mẫu thẻ."}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid gap-2.5 lg:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                    <label className="mb-1.5 block text-xs font-bold text-gray-700">
                      Mô tả chức năng thẻ
                    </label>
                    <Input
                      value={formData.card_function_description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          card_function_description: e.target.value,
                        }))
                      }
                      className={compactInputClass}
                      placeholder="Nhập mô tả..."
                    />
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                    <label className="mb-1.5 block text-xs font-bold text-gray-700">
                      Ghi chú
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      rows={2}
                      className="min-h-[72px] w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      placeholder="Nhập ghi chú..."
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 shadow-sm">
                  <div className="flex items-start gap-2.5 text-xs text-amber-900">
                    <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border border-amber-200 bg-white">
                      <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold">Lưu ý</div>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                        <span>• Cấp thẻ tại đây không tính vào doanh thu</span>
                        <span>• Bán thẻ tại thu ngân để tính doanh thu</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-shrink-0 items-center justify-end gap-3 border-t border-gray-200 bg-white px-5 py-3 shadow-lg">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-10 border-2 border-gray-300 bg-transparent px-5 text-sm font-semibold hover:bg-blue-600 hover:text-blue-50"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              className="h-10 bg-gradient-to-r from-blue-600 to-blue-700 px-6 text-sm font-bold text-white shadow-lg shadow-blue-500/30 hover:from-blue-700 hover:to-blue-800"
              disabled={isSubmitDisabled}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="animate-spin h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Đang xử lý...
                </span>
              ) : isUpdate ? (
                <span className="flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  Cập nhật thẻ
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  Cấp thẻ ({selectedCustomers.length})
                </span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
