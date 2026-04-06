"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { NumberInput } from "@/components/ui/number-input"
import { CreditCard, Layers, Loader2, X, UserCheck } from "lucide-react"
import { useGetCustomerVouchers } from "@/queries/voucher"
import {
  CardType,
  CardTypeOptions,
  ComboItemType,
  getComboItemName,
  getComboItemRefId,
  getVoucherInitialUses,
  getVoucherRemainingUses,
  getComboItemRemainingQuantity,
  getComboItemTotalQuantity,
  getComboItemType,
  getComboItemTypeLabel,
  normalizeComboItems,
  type IServiceCombo,
} from "@/lib/types/voucher"
import type { Customer } from "@/lib/api/customers"
import type { IUsedVoucher, IVoucherItem } from "@/lib/api/voucher"
import { OwnershipStatus } from "@/lib/types/enum"
import { useQueries } from "@tanstack/react-query"
import { getVoucherById } from "@/lib/api/voucher"
import { useOrderForm } from "@/contexts/order-form-context"
import type { IOrderData } from "@/contexts/reducer"
import { MultiEmployeeSelectDropdown } from "./employee-select-dropdown"
import { toast } from "sonner"

interface ServiceItem {
  id: string
  serviceId?: number
  itemType?: ComboItemType
  name: string
  duration: string
  remaining: number
  total: number
  selected: number
}

interface ServiceCard {
  id: string
  name: string
  code: string
  type: CardType
  services: ServiceItem[]
  voucherId: number
  customerVoucherId?: number
  row_version?: string
  detail?: IUsedVoucher
  comboServices?: IServiceCombo[] | null
}

type SelectedCardPayload = {
  id: string
  name: string
  code: string
  type: CardType
  voucherId: number
  customerVoucherId?: number
  remaining: number
  total: number
  row_version?: string
  detail?: IUsedVoucher
  serviceId?: number
  serviceName?: string
  comboItemType?: ComboItemType
  sourceVoucherName?: string
  sourceVoucherCode?: string
  employeeIds?: number[]
  employeeNames?: string[]
  quantity?: number
}

interface ServiceCardsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedCustomer: Partial<Customer> | null
  voucherInfor?: IOrderData["voucher_infor"]
  onAddToOrder?: (payload: {
    selectedCards: SelectedCardPayload[]
    selectedCardIds: string[]
    selectedComboServiceIds: string[]
  }) => boolean | void | Promise<boolean | void>
  initialStep?: "select" | "assign"
  presetCustomerVoucherId?: number | null
}

const CARD_TYPE_CONFIG = {
  [CardType.ByUsageCount]: {
    icon: Layers,
    color: "from-purple-500 to-violet-600",
    bgColor: "bg-purple-50",
    borderColor: "border-purple-300",
    textColor: "text-purple-700",
    selectedBorderColor: "border-purple-400",
    selectedBgColor: "bg-purple-50",
    hoverBorderColor: "hover:border-purple-200",
    badgeBg: "bg-purple-100",
  },
  [CardType.ByAmount]: {
    icon: CreditCard,
    color: "from-green-500 to-emerald-600",
    bgColor: "bg-green-50",
    borderColor: "border-green-300",
    textColor: "text-green-700",
    selectedBorderColor: "border-green-400",
    selectedBgColor: "bg-green-50",
    hoverBorderColor: "hover:border-green-200",
    badgeBg: "bg-green-100",
  },
  [CardType.Combo]: {
    icon: Layers,
    color: "from-blue-500 to-indigo-600",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-300",
    textColor: "text-blue-700",
    selectedBorderColor: "border-blue-400",
    selectedBgColor: "bg-blue-50",
    hoverBorderColor: "hover:border-blue-200",
    badgeBg: "bg-blue-100",
  },
}

function formatCurrencyVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount)
}

function getComboServiceTotal(service: IServiceCombo): number {
  return getComboItemTotalQuantity(service)
}

function getComboServiceRemaining(service: IServiceCombo): number {
  return getComboItemRemainingQuantity(service)
}

function getComboServiceName(service: IServiceCombo): string {
  return getComboItemName(service)
}

function getComboSelectionKey(
  cardId: string,
  itemId: number,
  itemType?: ComboItemType,
) {
  return `${cardId}:${itemType ?? ComboItemType.Service}:${itemId}`
}

export function ServiceCardsModal({
  open,
  onOpenChange,
  selectedCustomer,
  voucherInfor,
  onAddToOrder,
  initialStep,
  presetCustomerVoucherId,
}: ServiceCardsModalProps) {
  const { state } = useOrderForm()
  const activeVoucherInfor = voucherInfor ?? state.voucher_infor
  const { data: usedVouchers, isLoading } = useGetCustomerVouchers(Number(selectedCustomer?.id), {
    page_size: 20,
    ownership_status: OwnershipStatus.Purchased,
    types: [CardType.ByUsageCount, CardType.Combo],
  })

  const detailVoucherIds = useMemo(() => {
    const ids = new Set<number>()
    usedVouchers?.items
      ?.filter(
        (voucher) =>
          voucher.type === CardType.ByUsageCount || voucher.type === CardType.Combo,
      )
      .forEach((voucher) => {
        if (typeof voucher.voucher_id === "number") {
          ids.add(voucher.voucher_id)
        }
      })
    return Array.from(ids)
  }, [usedVouchers])

  const detailQueries = useQueries({
    queries: detailVoucherIds.map((id) => ({
      queryKey: ["voucher", id],
      queryFn: () => getVoucherById(id),
      enabled: open && detailVoucherIds.length > 0,
    })),
  })

  const voucherDetailsMap = useMemo(() => {
    const map = new Map<number, IVoucherItem>()
    detailQueries.forEach((query, index) => {
      const id = detailVoucherIds[index]
      if (query.data && typeof id === "number") {
        map.set(id, query.data)
      }
    })
    return map
  }, [detailQueries, detailVoucherIds])

  const comboServiceNameMap = useMemo(() => {
    const map = new Map<number, Map<number, string>>()
    activeVoucherInfor.combo.forEach((entry) => {
      if (!Number.isFinite(entry.customer_voucher_id)) return
      const serviceMap = new Map<number, string>()
      entry.usage_items.forEach((item) => {
        if (!Number.isFinite(item.service_id)) return
        const serviceId = item.service_id
        if (typeof serviceId !== "number") return
        if (item.service_name) {
          serviceMap.set(serviceId, item.service_name)
        }
      })
      if (serviceMap.size) {
        map.set(entry.customer_voucher_id, serviceMap)
      }
    })
    return map
  }, [activeVoucherInfor.combo])

  const serviceCards = useMemo(() => {
    if (!usedVouchers?.items) return []

    const cards: ServiceCard[] = []
    const allVouchers = usedVouchers.items

    allVouchers.forEach((voucher) => {
      if (voucher.type === CardType.ByUsageCount) {
        const totalUses = getVoucherInitialUses(voucher)
        const remainingUses = getVoucherRemainingUses(voucher)
        const detail = voucherDetailsMap.get(voucher.voucher_id)
        const detailServices = detail?.services || []
        const mappedServices = detailServices.length
          ? detailServices.map((service) => ({
            id: `${voucher.id}-service-${service.id}`,
            serviceId: service.id,
            name: getComboServiceName(service),
            duration: "",
            remaining: remainingUses,
            total: totalUses,
            selected: 0,
          }))
          : [
            {
              id: `${voucher.id}-service`,
              name: voucher.voucher_name,
              duration: "",
              remaining: remainingUses,
              total: totalUses,
              selected: 0,
            },
          ]
        cards.push({
          id: voucher.id.toString(),
          name: voucher.voucher_name,
          code: voucher.code || "",
          type: voucher.type,
          voucherId: voucher.voucher_id,
          customerVoucherId: voucher.id,
          row_version: voucher.row_version,
          detail: voucher,
          services: mappedServices,
        })
      } else if (voucher.type === CardType.Combo) {
        const detail = voucherDetailsMap.get(voucher.voucher_id)
        const comboServices = normalizeComboItems(
          voucher.combo_items,
          voucher.services,
        )
        const detailServices = normalizeComboItems(
          detail?.combo_items,
          detail?.services,
        )
        const fallbackServices = comboServiceNameMap
          .get(voucher.id)
          ?.entries()
          ? Array.from(comboServiceNameMap.get(voucher.id)!.entries()).map(
            ([serviceId, serviceName]) => ({
              id: serviceId,
              item_type: ComboItemType.Service,
              item_ref_id: serviceId,
              quantity: 0,
              unit_price: 0,
              note: "",
              service_name: serviceName,
            })
          )
          : []
        const resolvedComboServices =
          comboServices.length > 0
            ? comboServices.map((service) => {
              const serviceId = getComboItemRefId(service)
              const detailService = detailServices.find(
                (candidate) => getComboItemRefId(candidate) === serviceId,
              )
              const serviceName =
                service.item_name ||
                detailService?.item_name ||
                service.service_name ||
                detailService?.service_name ||
                `Dịch vụ #${serviceId}`
              return {
                ...detailService,
                ...service,
                id: serviceId,
                item_ref_id: serviceId,
                item_type:
                  service.item_type ?? detailService?.item_type ?? ComboItemType.Service,
                item_type_name:
                  service.item_type_name ?? detailService?.item_type_name,
                item_name:
                  service.item_name ||
                  detailService?.item_name ||
                  service.service_name ||
                  detailService?.service_name ||
                  undefined,
                service_name: serviceName,
                quantity:
                  service.quantity ??
                  detailService?.quantity ??
                  detailService?.initial_quantity ??
                  0,
                initial_quantity:
                  service.initial_quantity ??
                  detailService?.initial_quantity ??
                  service.quantity ??
                  detailService?.quantity ??
                  0,
                remaining_quantity:
                  service.remaining_quantity ??
                  detailService?.remaining_quantity ??
                  service.quantity ??
                  detailService?.quantity ??
                  0,
              }
            })
            : detailServices.length > 0
              ? detailServices.map((service) => ({
                ...service,
                id: getComboItemRefId(service),
                item_ref_id: getComboItemRefId(service),
                service_name: getComboServiceName(service),
              }))
              : fallbackServices
        cards.push({
          id: voucher.id.toString(),
          name: voucher.voucher_name,
          code: voucher.code || "",
          type: voucher.type,
          voucherId: voucher.voucher_id,
          customerVoucherId: voucher.id,
          row_version: voucher.row_version,
          detail: voucher,
          comboServices: resolvedComboServices,
          services: resolvedComboServices.length
            ? resolvedComboServices.map((service) => ({
              id: `${voucher.id}-combo-${getComboItemType(service)}-${service.id}`,
              name: getComboServiceName(service),
              itemType: getComboItemType(service),
              duration: "",
              remaining: getComboServiceRemaining(service),
              total: getComboServiceTotal(service),
              selected: 0,
            }))
            : [
              {
                id: `${voucher.id}-combo-service`,
                name: voucher.voucher_name,
                duration: "",
                remaining: 0,
                total: 0,
                selected: 0,
              },
            ],
        })
      }
    })

    return cards
  }, [comboServiceNameMap, voucherDetailsMap, usedVouchers])

  const [selectedCardIds, setSelectedCardIds] = useState<Set<string>>(new Set())
  const [selectedComboServiceIds, setSelectedComboServiceIds] = useState<Set<string>>(new Set())
  const [hasUserEditedSelection, setHasUserEditedSelection] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [currentStep, setCurrentStep] = useState<"select" | "assign">("select")
  const [employeeAssignments, setEmployeeAssignments] = useState<Record<string, number[]>>({})
  const [employeeAssignmentNames, setEmployeeAssignmentNames] = useState<Record<string, string[]>>({})
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const presetAppliedRef = useRef<number | null>(null)

  useEffect(() => {
    if (!open) {
      setIsInitialized(false)
      setHasUserEditedSelection(false)

      setCurrentStep("select")
      setEmployeeAssignments({})
      setEmployeeAssignmentNames({})
      setQuantities({})
      presetAppliedRef.current = null
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    if (initialStep === "assign") {
      setCurrentStep("assign")
    }
  }, [initialStep, open])

  useEffect(() => {
    if (!open || serviceCards.length === 0 || isInitialized || hasUserEditedSelection) return

    const cardIdByCustomerVoucherId = new Map(
      serviceCards
        .filter((card) => typeof card.customerVoucherId === "number")
        .map((card) => [card.customerVoucherId as number, card.id]),
    )

    const nextSelectedCards = new Set<string>()
    const nextQuantities: Record<string, number> = {}

    activeVoucherInfor.times.forEach((entry) => {
      const cardId = cardIdByCustomerVoucherId.get(entry.customer_voucher_id)
      if (cardId) {
        nextSelectedCards.add(cardId)
        // Calculate total quantity from usage_items
        const totalQuantity = entry.usage_items.reduce((sum, item) => sum + (item.qty || 1), 0)
        nextQuantities[cardId] = totalQuantity
      }
    })

    const nextSelectedCombo = new Set<string>()
    activeVoucherInfor.combo.forEach((entry) => {
      const cardId = cardIdByCustomerVoucherId.get(entry.customer_voucher_id)
      if (!cardId) return
      const comboCard = serviceCards.find((card) => card.id === cardId)
      entry.usage_items.forEach((item) => {
        if (!Number.isFinite(item.service_id)) return
        const serviceId = Number(item.service_id)
        const resolvedItemType =
          typeof (item as any).item_type === "number"
            ? (item as any).item_type
            : comboCard?.comboServices?.find(
                (candidate) => candidate.id === serviceId,
              )?.item_type
        const key = getComboSelectionKey(
          cardId,
          serviceId,
          resolvedItemType,
        )
        nextSelectedCombo.add(key)
        nextQuantities[key] = item.qty || 1
      })
    })

    serviceCards.forEach((card) => {
      if (card.type !== CardType.Combo || !card.comboServices || card.comboServices.length !== 1) return
      const onlyService = card.comboServices[0]
      const hasSelectionForCard = Array.from(nextSelectedCombo).some((key) => key.startsWith(`${card.id}:`))
      if (!hasSelectionForCard) {
        const key = getComboSelectionKey(
          card.id,
          onlyService.id,
          getComboItemType(onlyService),
        )
        nextSelectedCombo.add(key)
        nextQuantities[key] = 1
      }
    })

    const nextEmployeeAssignments: Record<string, number[]> = {}
    const nextEmployeeAssignmentNames: Record<string, string[]> = {}
    const extractEmployeeIds = (item: { service_employee_id?: number; service_employee_ids?: number[] }) => {
      const ids = Array.isArray(item.service_employee_ids)
        ? item.service_employee_ids.filter((id) => typeof id === "number")
        : []
      if (ids.length) return ids
      return typeof item.service_employee_id === "number" ? [item.service_employee_id] : []
    }
    const extractEmployeeNames = (item: { service_employee_name?: string; service_employee_names?: string[] }) => {
      const names = Array.isArray(item.service_employee_names)
        ? item.service_employee_names.filter((name) => Boolean(name))
        : []
      if (names.length) return names
      return item.service_employee_name ? [item.service_employee_name] : []
    }

    activeVoucherInfor.times.forEach((entry) => {
      const cardId = cardIdByCustomerVoucherId.get(entry.customer_voucher_id)
      if (!cardId) return
      entry.usage_items.forEach((item) => {
        const employeeIds = extractEmployeeIds(item)
        if (employeeIds.length) {
          nextEmployeeAssignments[cardId] = employeeIds
        }
        const names = extractEmployeeNames(item)
        if (names.length) {
          nextEmployeeAssignmentNames[cardId] = names
        }
      })
    })

    activeVoucherInfor.combo.forEach((entry) => {
      const cardId = cardIdByCustomerVoucherId.get(entry.customer_voucher_id)
      if (!cardId) return
      const comboCard = serviceCards.find((card) => card.id === cardId)
      entry.usage_items.forEach((item) => {
        if (!Number.isFinite(item.service_id)) return
        const serviceId = Number(item.service_id)
        const resolvedItemType =
          typeof (item as any).item_type === "number"
            ? (item as any).item_type
            : comboCard?.comboServices?.find(
                (candidate) => candidate.id === serviceId,
              )?.item_type
        const key = getComboSelectionKey(
          cardId,
          serviceId,
          resolvedItemType,
        )
        const employeeIds = extractEmployeeIds(item)
        if (employeeIds.length) {
          nextEmployeeAssignments[key] = employeeIds
        }
        const names = extractEmployeeNames(item)
        if (names.length) {
          nextEmployeeAssignmentNames[key] = names
        }
      })
    })

    setSelectedCardIds(nextSelectedCards)
    setSelectedComboServiceIds(nextSelectedCombo)
    setEmployeeAssignments(nextEmployeeAssignments)
    setEmployeeAssignmentNames(nextEmployeeAssignmentNames)
    setQuantities(nextQuantities)
    setIsInitialized(true)
  }, [open, serviceCards, isInitialized, hasUserEditedSelection, activeVoucherInfor.combo, activeVoucherInfor.times])

  useEffect(() => {
    if (!open || !presetCustomerVoucherId || serviceCards.length === 0) return

    const normalizedPresetId = Number(presetCustomerVoucherId)
    if (presetAppliedRef.current === normalizedPresetId) return

    const targetCard = serviceCards.find((card) => {
      const customerVoucherId = Number(card.customerVoucherId ?? card.id)
      return Number(customerVoucherId) === normalizedPresetId
    })
    if (!targetCard) return

    setHasUserEditedSelection(true)
    setIsInitialized(true)

    if (targetCard.type === CardType.Combo && targetCard.comboServices?.length) {
      setSelectedComboServiceIds((prev) => {
        const comboSet = new Set(prev)
        targetCard.comboServices?.forEach((service) => {
          comboSet.add(
            getComboSelectionKey(
              targetCard.id,
              service.id,
              getComboItemType(service),
            ),
          )
        })
        return comboSet
      })
      setQuantities((prev) => {
        const next = { ...prev }
        targetCard.comboServices?.forEach((service) => {
          const key = getComboSelectionKey(
            targetCard.id,
            service.id,
            getComboItemType(service),
          )
          const maxQty = Math.max(1, getComboServiceRemaining(service))
          const prevQty = prev[key] || 1
          next[key] = Math.max(1, Math.min(prevQty, maxQty))
        })
        return next
      })
    } else {
      setSelectedCardIds((prev) => {
        const next = new Set(prev)
        next.add(targetCard.id)
        return next
      })
      setQuantities((prev) => ({
        ...prev,
        [targetCard.id]: prev[targetCard.id] || 1,
      }))
    }

    if (initialStep === "assign") {
      setCurrentStep("assign")
    }
    presetAppliedRef.current = normalizedPresetId
  }, [initialStep, open, presetCustomerVoucherId, serviceCards])

  const toggleCardSelection = (cardId: string) => {
    setHasUserEditedSelection(true)
    setSelectedCardIds((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(cardId)) {
        newSet.delete(cardId)
        setQuantities((prev) => {
          const updated = { ...prev }
          delete updated[cardId]
          return updated
        })
      } else {
        newSet.add(cardId)
        setQuantities((prev) => ({
          ...prev,
          [cardId]: prev[cardId] || 1,
        }))
      }
      return newSet
    })
  }

  const toggleComboServiceSelection = (
    cardId: string,
    serviceId: number,
    itemType?: ComboItemType,
  ) => {
    setHasUserEditedSelection(true)
    const key = getComboSelectionKey(cardId, serviceId, itemType)
    setSelectedComboServiceIds((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(key)) {
        newSet.delete(key)
        setQuantities((prev) => {
          const updated = { ...prev }
          delete updated[key]
          return updated
        })
      } else {
        newSet.add(key)
        setQuantities((prev) => ({
          ...prev,
          [key]: prev[key] || 1,
        }))
      }
      return newSet
    })
  }

  const handleProceedToAssignment = () => {
    setCurrentStep("assign")
  }

  const handleBackToSelection = () => {
    setCurrentStep("select")
  }

  const buildSelectionPayload = () => {
    const missingAssignments: string[] = []
    const selectedCards: SelectedCardPayload[] = []

    serviceCards.forEach((card) => {
      if (card.type === CardType.Combo) {
        const comboServices = card.comboServices || []
        comboServices
          .filter((service) =>
            selectedComboServiceIds.has(
              getComboSelectionKey(
                card.id,
                service.id,
                getComboItemType(service),
              ),
            ),
          )
          .forEach((service) => {
            const key = getComboSelectionKey(
              card.id,
              service.id,
              getComboItemType(service),
            )
            const serviceName = getComboServiceName(service)
            const comboItemType = getComboItemType(service)
            if (
              comboItemType === ComboItemType.Service &&
              !employeeAssignments[key]?.length
            ) {
              missingAssignments.push(`${card.code} - ${serviceName}`)
            }
            selectedCards.push({
              id: `${card.id}-${service.id}`,
              name: serviceName,
              serviceName,
              serviceId: service.id,
              code: card.code,
              type: card.type,
              voucherId: card.voucherId,
              customerVoucherId: card.customerVoucherId,
              remaining: getComboServiceRemaining(service),
              total: getComboServiceTotal(service),
              row_version: card.row_version,
              detail: card.detail,
              comboItemType,
              sourceVoucherName: card.name,
              sourceVoucherCode: card.code,
              employeeIds: employeeAssignments[key] || [],
              employeeNames: employeeAssignmentNames[key] || [],
              quantity: quantities[key] || 1,
            })
          })
        return
      }

      if (!selectedCardIds.has(card.id)) return

      selectedCards.push({
        id: card.id,
        name: card.name,
        code: card.code,
        type: card.type,
        voucherId: card.voucherId,
        customerVoucherId: card.customerVoucherId,
        remaining: card.services.reduce((sum, s) => sum + s.remaining, 0),
        total: card.services.reduce((sum, s) => sum + s.total, 0),
        row_version: card.row_version,
        detail: card.detail,
        employeeIds: employeeAssignments[card.id] || [],
        employeeNames: employeeAssignmentNames[card.id] || [],
        quantity: quantities[card.id] || 1,
      })
    })

    return { missingAssignments, selectedCards }
  }

  const handleDone = async () => {
    const { missingAssignments, selectedCards } = buildSelectionPayload()
    if (missingAssignments.length) {
      toast.error("Vui lòng chọn nhân viên thực hiện cho các dịch vụ trong thẻ combo đã chọn.")
      return
    }

    if (onAddToOrder) {
      await onAddToOrder({
        selectedCards,
        selectedCardIds: Array.from(selectedCardIds),
        selectedComboServiceIds: Array.from(selectedComboServiceIds),
      })
    }

    setSelectedCardIds(new Set())
    setSelectedComboServiceIds(new Set())
    setEmployeeAssignments({})
    setCurrentStep("select")
    onOpenChange(false)
  }

  const handleUpdateSelection = async () => {
    const { missingAssignments, selectedCards } = buildSelectionPayload()
    if (missingAssignments.length) {
      toast.error("Vui lòng chọn nhân viên thực hiện cho các dịch vụ trong thẻ combo đã chọn.")
      return
    }

    if (onAddToOrder) {
      await onAddToOrder({
        selectedCards,
        selectedCardIds: Array.from(selectedCardIds),
        selectedComboServiceIds: Array.from(selectedComboServiceIds),
      })
    }

    setSelectedCardIds(new Set())
    setSelectedComboServiceIds(new Set())
    setEmployeeAssignments({})
    setQuantities({})
    setCurrentStep("select")
    onOpenChange(false)
  }

  const hasSelectedCards = selectedCardIds.size + selectedComboServiceIds.size > 0

  const getCardTypeLabel = (type: CardType) =>
    CardTypeOptions.find((option) => option.value === type)?.label || "Không xác định"

  const getComboItems = (card: ServiceCard) => {
    if (card.comboServices?.length) {
      return card.comboServices.map(
        (service) =>
          `${getComboServiceName(service)} ${getComboServiceRemaining(service)}/${getComboServiceTotal(service)}`,
      )
    }
    const raw = card.detail?.card_function_description || card.detail?.description || ""
    return raw
      .split(/[\n,;•]+/g)
      .map((item) => item.trim())
      .filter(Boolean)
  }

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent showCloseButton={false} className="max-w-4xl max-h-[80vh] p-0 gap-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
            className="absolute right-3 top-3 h-8 w-8 rounded-full bg-white/80 backdrop-blur-sm text-slate-600 shadow-sm hover:bg-white z-10"
          >
            <X className="h-4 w-4" />
          </Button>
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              <p className="text-sm text-gray-500">Đang tải...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  if (!selectedCustomer) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent showCloseButton={false} className="max-w-4xl max-h-[80vh] p-0 gap-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
            className="absolute right-3 top-3 h-8 w-8 rounded-full bg-white/80 backdrop-blur-sm text-slate-600 shadow-sm hover:bg-white z-10"
          >
            <X className="h-4 w-4" />
          </Button>
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <CreditCard className="w-12 h-12 text-gray-300" />
              <p className="text-sm text-gray-500">Vui lòng chọn khách hàng</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  if (serviceCards.length === 0) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent showCloseButton={false} className="max-w-4xl max-h-[80vh] p-0 gap-0 overflow-hidden">
          <DialogHeader className="px-5 py-3 border-b bg-gradient-to-r from-blue-500 to-blue-600">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-white" />
                </div>
                <div>
                  <DialogTitle className="text-base font-semibold text-white">Thẻ dịch vụ</DialogTitle>
                  <p className="text-xs text-blue-100">Chọn dịch vụ từ thẻ của bạn</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 rounded-full text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <CreditCard className="w-12 h-12 text-gray-300" />
              <p className="text-sm text-gray-500">Khách hàng chưa có thẻ dịch vụ nào</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[85vh] p-0 gap-0 flex flex-col overflow-hidden" showCloseButton={false}>
        <DialogHeader className="px-5 py-3.5 border-b bg-gradient-to-r from-blue-500 to-blue-600 flex-shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
                {currentStep === "select" ? (
                  <CreditCard className="w-5 h-5 text-white" />
                ) : (
                  <UserCheck className="w-5 h-5 text-white" />
                )}
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-white">
                  {currentStep === "select" ? "Chọn thẻ dịch vụ" : "Gán nhân viên phục vụ"}
                </DialogTitle>
                <p className="text-xs text-blue-100">
                  {currentStep === "select"
                    ? "Bước 1: Chọn thẻ để sử dụng dịch vụ"
                    : "Bước 2: Chọn nhân viên thực hiện cho từng dịch vụ"}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 rounded-full text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {currentStep === "select" ? (
          <>
            {/* Selection Step - increased font sizes */}
            <div className="overflow-y-auto px-5 py-4 bg-gray-50 flex-1">
              <div className="space-y-3">
                {serviceCards.map((card) => {
                  const config = CARD_TYPE_CONFIG[card.type]
                  const TypeIcon = config.icon
                  const totalRemaining = card.services.reduce((sum, s) => sum + s.remaining, 0)
                  const totalServices = card.services.reduce((sum, s) => sum + s.total, 0)
                  const usagePercent = totalServices > 0 ? (totalRemaining / totalServices) * 100 : 0
                  const isSelected = selectedCardIds.has(card.id)
                  const isComboCard = card.type === CardType.Combo
                  const isOutOfUses = card.type !== CardType.ByAmount && totalRemaining <= 0

                  return (
                    <div
                      key={card.id}
                      className={`bg-white rounded-lg border-2 transition-all ${isSelected
                        ? `${config.selectedBorderColor} shadow-md`
                        : `border-gray-200 hover:border-gray-300 hover:shadow-sm`
                        } ${isOutOfUses ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                      onClick={() => !isComboCard && !isOutOfUses && toggleCardSelection(card.id)}
                    >
                      <div className="p-3">
                        <div className="flex items-center gap-3 mb-2">
                          <div
                            className={`w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br ${config.color} flex-shrink-0`}
                          >
                            <TypeIcon className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-sm text-gray-900 truncate">{card.name}</h4>
                            <div className="flex items-center gap-2 text-xs">
                              <span className={`px-2 py-0.5 rounded ${config.badgeBg} ${config.textColor} font-medium`}>
                                {getCardTypeLabel(card.type)}
                              </span>
                              <span className="text-gray-600 font-medium">{card.code}</span>
                              {isOutOfUses && (
                                <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 font-semibold">
                                  Hết lượt
                                </span>
                              )}
                            </div>
                          </div>
                          {!isComboCard && (
                            <div
                              className={`w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center ${isSelected
                                ? `${config.selectedBorderColor} bg-gradient-to-br ${config.color}`
                                : "border-gray-300 bg-white"
                                }`}
                            >
                              {isSelected && <X className="w-3 h-3 text-white" />}
                            </div>
                          )}
                        </div>

                        {/* Progress bar */}
                        {card.type !== CardType.ByAmount && (
                          <div className="mb-2">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-xs text-gray-600">Tổng số lần sử dụng</span>
                              <span className="text-xs font-semibold text-gray-900">
                                {totalRemaining}/{totalServices}
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full bg-gradient-to-r ${config.color} transition-all`}
                                style={{ width: `${usagePercent}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {!isComboCard && card.type !== CardType.ByAmount && !isOutOfUses && (
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <span className="text-xs font-semibold text-gray-700">Số lần dùng</span>
                            <div className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 text-gray-700"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setHasUserEditedSelection(true)
                                  const currentQty = quantities[card.id] || 1
                                  const next = Math.max(1, currentQty - 1)
                                  setQuantities((prev) => ({ ...prev, [card.id]: next }))
                                }}
                              >
                                -
                              </Button>
                              <div className="w-16">
                                <NumberInput
                                  min={1}
                                  max={Math.max(1, totalRemaining)}
                                  value={quantities[card.id] || 1}
                                  onChange={(val) => {
                                    setHasUserEditedSelection(true)
                                    const next = Math.max(1, Math.min(Math.floor(val) || 1, Math.max(1, totalRemaining)))
                                    setQuantities((prev) => ({ ...prev, [card.id]: next }))
                                  }}
                                  className="h-8 text-sm font-semibold text-center"
                                  onClick={(e) => e.stopPropagation()}
                                />
                              </div>
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 text-gray-700"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setHasUserEditedSelection(true)
                                  const currentQty = quantities[card.id] || 1
                                  const next = Math.max(1, Math.min(currentQty + 1, Math.max(1, totalRemaining)))
                                  setQuantities((prev) => ({ ...prev, [card.id]: next }))
                                }}
                              >
                                +
                              </Button>
                            </div>
                          </div>
                        )}

                        {card.type === CardType.ByAmount && (
                          <div className="text-sm font-bold text-green-600 mb-2">
                            Còn lại: {formatCurrencyVND(totalRemaining)}
                          </div>
                        )}

                        {/* Combo services selection */}
                        {isComboCard && card.comboServices && card.comboServices.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-gray-100">
                            <p className="text-xs font-semibold text-gray-700 mb-2">Chọn hạng mục trong combo</p>
                            <div className="flex flex-wrap gap-2">
                              {card.comboServices.map((service) => {
                                const key = getComboSelectionKey(
                                  card.id,
                                  service.id,
                                  getComboItemType(service),
                                )
                                const isServiceSelected = selectedComboServiceIds.has(key)
                                const serviceRemaining = getComboServiceRemaining(service)
                                const serviceTotal = getComboServiceTotal(service)
                                const isServiceDisabled = isOutOfUses || serviceRemaining <= 0
                                return (
                                  <button
                                    key={key}
                                    type="button"
                                    disabled={isServiceDisabled}
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      if (!isServiceDisabled) {
                                        toggleComboServiceSelection(
                                          card.id,
                                          service.id,
                                          getComboItemType(service),
                                        )
                                      }
                                    }}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs transition-all ${isServiceSelected
                                      ? "border-blue-400 bg-blue-50 text-blue-800 font-semibold shadow-sm"
                                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-300"
                                      } ${isServiceDisabled ? "opacity-60 cursor-not-allowed" : ""}`}
                                  >
                                    <span className="truncate font-medium">{getComboServiceName(service)}</span>
                                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
                                      {getComboItemTypeLabel(service)}
                                    </span>
                                    <span className="text-[10px] text-gray-600 whitespace-nowrap font-semibold">
                                      Còn: {serviceRemaining}/{serviceTotal}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                            {card.comboServices.map((service) => {
                              const key = getComboSelectionKey(
                                card.id,
                                service.id,
                                getComboItemType(service),
                              )
                              if (!selectedComboServiceIds.has(key)) return null
                              const serviceRemaining = getComboServiceRemaining(service)
                              const serviceTotal = getComboServiceTotal(service)
                              return (
                                <div
                                  key={`${key}-qty`}
                                  className="mt-2 flex items-center justify-between rounded border border-blue-100 bg-white px-3 py-2"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <span className="text-xs font-semibold text-gray-700">
                                    {getComboServiceName(service)} ({serviceRemaining}/{serviceTotal})
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="outline"
                                      className="h-8 w-8 text-gray-700"
                                      onClick={() => {
                                        setHasUserEditedSelection(true)
                                        const currentQty = quantities[key] || 1
                                        const next = Math.max(1, currentQty - 1)
                                        setQuantities((prev) => ({ ...prev, [key]: next }))
                                      }}
                                    >
                                      -
                                    </Button>
                                    <div className="w-16">
                                      <NumberInput
                                        min={1}
                                        max={Math.max(1, serviceRemaining)}
                                        value={quantities[key] || 1}
                                        onChange={(val) => {
                                          setHasUserEditedSelection(true)
                                          const next = Math.max(
                                            1,
                                            Math.min(Math.floor(val) || 1, Math.max(1, serviceRemaining)),
                                          )
                                          setQuantities((prev) => ({ ...prev, [key]: next }))
                                        }}
                                        className="h-8 text-sm font-semibold text-center"
                                      />
                                    </div>
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="outline"
                                      className="h-8 w-8 text-gray-700"
                                      onClick={() => {
                                        setHasUserEditedSelection(true)
                                        const currentQty = quantities[key] || 1
                                        const next = Math.max(
                                          1,
                                          Math.min(currentQty + 1, Math.max(1, serviceRemaining)),
                                        )
                                        setQuantities((prev) => ({ ...prev, [key]: next }))
                                      }}
                                    >
                                      +
                                    </Button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <DialogFooter className="px-5 py-3.5 border-t bg-white flex-row justify-between items-center gap-3 flex-shrink-0">
              <div className="text-sm text-gray-700">
                <span className="font-bold text-gray-900 text-base">
                  {selectedCardIds.size + selectedComboServiceIds.size}
                </span>{" "}
                thẻ được chọn
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="px-5 h-10 border-green-200 text-green-700 hover:bg-green-500 font-semibold rounded-lg text-sm bg-transparent disabled:opacity-50"
                  onClick={handleUpdateSelection}
                  disabled={!hasUserEditedSelection}
                >
                  Cập nhật
                </Button>
                <Button
                  variant="outline"
                  className="px-5 h-10 border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold rounded-lg text-sm bg-transparent"
                  onClick={() => {
                    setSelectedCardIds(new Set())
                    setSelectedComboServiceIds(new Set())
                    setEmployeeAssignments({})
                    setQuantities({})
                    onOpenChange(false)
                  }}
                >
                  Bỏ qua
                </Button>
                <Button
                  className="px-5 h-10 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold rounded-lg text-sm disabled:opacity-50"
                  onClick={handleProceedToAssignment}
                  disabled={!hasSelectedCards}
                >
                  Tiếp theo
                </Button>
              </div>
            </DialogFooter>
          </>
        ) : (
          <>
            {/* Assignment Step - redesigned with softer colors and cleaner layout */}
            <div className="overflow-y-auto px-5 py-4 bg-gray-50 flex-1">
              <div className="space-y-3">
                {serviceCards.map((card) => {
                  const config = CARD_TYPE_CONFIG[card.type]
                  const isComboCard = card.type === CardType.Combo

                  if (isComboCard) {
                    const selectedServices = card.comboServices?.filter((service) =>
                      selectedComboServiceIds.has(
                        getComboSelectionKey(
                          card.id,
                          service.id,
                          getComboItemType(service),
                        ),
                      ),
                    )
                    if (!selectedServices || selectedServices.length === 0) return null

                    return (
                      <div key={card.id} className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
                        <div className="flex items-center gap-3 mb-3 pb-3 border-b border-gray-100">
                          <div
                            className={`w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br ${config.color}`}
                          >
                            <Layers className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-gray-900">{card.name}</h4>
                            <p className="text-xs text-gray-600">{card.code}</p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {selectedServices.map((service) => {
                            const key = getComboSelectionKey(
                              card.id,
                              service.id,
                              getComboItemType(service),
                            )
                            const requiresEmployee =
                              getComboItemType(service) === ComboItemType.Service
                            return (
                              <div key={key} className="bg-gray-50 rounded-lg border border-gray-200 p-3">
                                <div className="flex items-center justify-between gap-3 mb-2.5">
                                  <div className="min-w-0">
                                    <span className="text-sm font-bold text-gray-900">{getComboServiceName(service)}</span>
                                    <p className="text-[11px] text-gray-500">
                                      {getComboItemTypeLabel(service)}
                                    </p>
                                  </div>
                                  <span className="text-xs px-2 py-0.5 bg-white border border-gray-300 rounded font-semibold text-gray-700">
                                    Còn: {getComboServiceRemaining(service)}/{getComboServiceTotal(service)}
                                  </span>
                                </div>
                                {requiresEmployee ? (
                                  <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                                      <UserCheck className="w-3.5 h-3.5" />
                                      Nhân viên thực hiện
                                    </label>
                                    <MultiEmployeeSelectDropdown
                                      values={employeeAssignments[key] || []}
                                      onChange={(ids) => {
                                        setEmployeeAssignments((prev) => {
                                          if (ids.length) {
                                            return { ...prev, [key]: ids }
                                          }
                                          const next = { ...prev }
                                          delete next[key]
                                          return next
                                        })
                                      }}
                                      onChangeDetailed={(ids, employees) => {
                                        setEmployeeAssignmentNames((prev) => {
                                          if (ids.length) {
                                            return {
                                              ...prev,
                                              [key]: employees.map((emp) => emp.full_name),
                                            }
                                          }
                                          const next = { ...prev }
                                          delete next[key]
                                          return next
                                        })
                                      }}
                                      placeholder="Chọn nhân viên"
                                      className="w-full h-10 text-sm bg-blue-500 hover:bg-blue-400 text-white cursor-pointer"
                                      showFullName
                                    />
                                  </div>
                                ) : (
                                  <div className="rounded-md border border-dashed border-gray-300 bg-white px-3 py-2 text-xs text-gray-600">
                                    Hạng mục này không cần chọn nhân viên thực hiện.
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  }

                  if (!selectedCardIds.has(card.id)) return null

                  return (
                    <div key={card.id} className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br ${config.color}`}
                        >
                          <CreditCard className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-bold text-sm text-gray-900">{card.name}</h4>
                          <p className="text-xs text-gray-600">{card.code}</p>
                        </div>
                      </div>

                      <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
                        <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                          <UserCheck className="w-3.5 h-3.5" />
                          Nhân viên thực hiện
                        </label>
                        <MultiEmployeeSelectDropdown
                          values={employeeAssignments[card.id] || []}
                          onChange={(ids) => {
                            setEmployeeAssignments((prev) => {
                              if (ids.length) {
                                return { ...prev, [card.id]: ids }
                              }
                              const next = { ...prev }
                              delete next[card.id]
                              return next
                            })
                          }}
                          onChangeDetailed={(ids, employees) => {
                            setEmployeeAssignmentNames((prev) => {
                              if (ids.length) {
                                return {
                                  ...prev,
                                  [card.id]: employees.map((emp) => emp.full_name),
                                }
                              }
                              const next = { ...prev }
                              delete next[card.id]
                              return next
                            })
                          }}
                          placeholder="Chọn nhân viên"
                          className="w-full h-10 text-sm text-white bg-blue-500 hover:bg-blue-600"
                          showFullName
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <DialogFooter className="px-5 py-3.5 border-t bg-white flex-row justify-between items-center gap-3 flex-shrink-0">
              <Button
                variant="outline"
                className="px-5 h-10 border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold rounded-lg text-sm bg-transparent"
                onClick={handleBackToSelection}
              >
                ← Quay lại
              </Button>
              <Button
                className="px-6 h-10 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold rounded-lg text-sm shadow-sm"
                onClick={handleDone}
              >
                Xác nhận
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog >
  )
}
