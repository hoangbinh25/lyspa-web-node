import type {
  IOrderAdjustmentItemDelta,
  IOrderAdjustmentVoucherDelta,
} from "@/lib/api/order"
import { OrderItemType } from "@/lib/types/enum"
import { formatCurrencyVND } from "@/lib/utils/currency"

type ParsedAdjustmentMetadata = {
  summaryItems: string[]
  note?: string | null
  warning?: string | null
  errorCode?: string | null
}

const formatCount = (value: number) => value.toLocaleString("vi-VN")

const parseMetadataObject = (metadataJson?: string | null) => {
  if (!metadataJson) return null

  try {
    const parsed = JSON.parse(metadataJson)
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null
  } catch {
    return null
  }
}

const getItemTypeLabel = (type: number) => {
  switch (type) {
    case OrderItemType.ServiceSession:
      return "DV"
    case OrderItemType.Product:
      return "SP"
    case OrderItemType.Voucher:
      return "Thẻ"
    default:
      return "Mục"
  }
}

const formatMoneyChange = (before: number, after: number) =>
  `${formatCurrencyVND(before)} -> ${formatCurrencyVND(after)}`

const formatCountChange = (before: number, after: number) =>
  `${formatCount(before)} -> ${formatCount(after)}`

export const buildOrderAdjustmentSummaryItems = ({
  itemDeltas,
  voucherDeltas,
  initialGrandTotal,
  newGrandTotal,
  initialPaidTotal,
  newPaidTotal,
  isForced,
}: {
  itemDeltas: IOrderAdjustmentItemDelta[]
  voucherDeltas: IOrderAdjustmentVoucherDelta[]
  initialGrandTotal: number
  newGrandTotal: number
  initialPaidTotal: number
  newPaidTotal: number
  isForced?: boolean
}) => {
  const summaryItems: string[] = []

  itemDeltas.forEach((item) => {
    const name = item.itemName?.trim() || `#${item.refId}`
    const parts: string[] = []

    if (item.oldQty !== item.newQty) {
      parts.push(`SL ${formatCountChange(item.oldQty, item.newQty)}`)
    }

    if (
      typeof item.oldUnitPrice === "number" &&
      typeof item.newUnitPrice === "number" &&
      Math.abs(item.oldUnitPrice - item.newUnitPrice) > 0.01
    ) {
      parts.push(`Giá ${formatMoneyChange(item.oldUnitPrice, item.newUnitPrice)}`)
    } else if (typeof item.newUnitPrice === "number" && item.oldQty === 0) {
      parts.push(`Giá ${formatCurrencyVND(item.newUnitPrice)}`)
    }

    if (parts.length === 0) return
    summaryItems.push(`${getItemTypeLabel(item.type)} ${name}: ${parts.join(" • ")}`)
  })

  voucherDeltas.forEach((voucher) => {
    const voucherName = voucher.voucherName?.trim() || `#${voucher.customerVoucherId}`

    if (voucher.voucherType === "money") {
      summaryItems.push(
        `Thẻ tiền ${voucherName}: ${formatMoneyChange(
          Number(voucher.oldAmountUsed || 0),
          Number(voucher.newAmountUsed || 0),
        )}`,
      )
      return
    }

    if (voucher.voucherType === "combo" && voucher.serviceDeltas?.length) {
      voucher.serviceDeltas.forEach((serviceDelta) => {
        const serviceName = serviceDelta.serviceName?.trim() || `#${serviceDelta.serviceId}`
        summaryItems.push(
          `Combo ${voucherName} / ${serviceName}: ${formatCountChange(
            serviceDelta.oldQty,
            serviceDelta.newQty,
          )}`,
        )
      })
      return
    }

    summaryItems.push(
      `${voucher.voucherType === "combo" ? "Thẻ combo" : "Thẻ lượt"} ${voucherName}: ${formatCountChange(
        Number(voucher.oldUses || 0),
        Number(voucher.newUses || 0),
      )}`,
    )
  })

  if (Math.abs(initialGrandTotal - newGrandTotal) > 0.01) {
    summaryItems.push(`Tổng tiền: ${formatMoneyChange(initialGrandTotal, newGrandTotal)}`)
  }

  if (Math.abs(initialPaidTotal - newPaidTotal) > 0.01) {
    summaryItems.push(`Khách trả: ${formatMoneyChange(initialPaidTotal, newPaidTotal)}`)
  }

  if (isForced) {
    summaryItems.push("Force: vượt khóa thời gian")
  }

  return summaryItems
}

export const buildOrderAdjustmentMetadataJson = (summaryItems: string[]) => {
  return summaryItems.length ? JSON.stringify({ summaryItems }) : undefined
}

export const inferOrderAdjustmentType = ({
  itemDeltas,
  voucherDeltas,
  initialGrandTotal,
  newGrandTotal,
  initialPaidTotal,
  newPaidTotal,
}: {
  itemDeltas: IOrderAdjustmentItemDelta[]
  voucherDeltas: IOrderAdjustmentVoucherDelta[]
  initialGrandTotal: number
  newGrandTotal: number
  initialPaidTotal: number
  newPaidTotal: number
}) => {
  const hasItemChanges = itemDeltas.length > 0
  const hasVoucherChanges = voucherDeltas.length > 0
  const hasFinancialChanges =
    Math.abs(initialGrandTotal - newGrandTotal) > 0.01 ||
    Math.abs(initialPaidTotal - newPaidTotal) > 0.01

  if ((hasItemChanges && hasVoucherChanges) || (hasItemChanges && hasFinancialChanges) || (hasVoucherChanges && hasFinancialChanges)) {
    return "MixedUpdate"
  }
  if (hasItemChanges) return "ItemUpdated"
  if (hasVoucherChanges) return "VoucherAdjusted"
  if (hasFinancialChanges) return "FinancialUpdated"
  return "OrderAdjusted"
}

export const extractOrderAdjustmentMetadata = (metadataJson?: string | null): ParsedAdjustmentMetadata => {
  const metadata = parseMetadataObject(metadataJson)
  const rawSummaryItems = metadata?.summaryItems ?? metadata?.summary_items
  const summaryItems = Array.isArray(rawSummaryItems)
    ? rawSummaryItems
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
    : []

  const note = typeof metadata?.note === "string" ? metadata.note : null
  const warning = typeof metadata?.warning === "string" ? metadata.warning : null
  const errorCode =
    typeof metadata?.errorCode === "string"
      ? metadata.errorCode
      : typeof metadata?.error_code === "string"
        ? metadata.error_code
        : null

  return {
    summaryItems,
    note,
    warning,
    errorCode,
  }
}

export const getOrderAdjustmentStatusLabel = (status?: string | null) => {
  switch (status) {
    case "Approved":
      return "Đã duyệt"
    case "PendingApproval":
      return "Chờ duyệt"
    case "Rejected":
      return "Từ chối"
    case "Draft":
      return "Nháp"
    default:
      return status || "Không rõ"
  }
}

export const getOrderAdjustmentStatusClassName = (status?: string | null) => {
  switch (status) {
    case "Approved":
      return "border-emerald-200 bg-emerald-50 text-emerald-700"
    case "PendingApproval":
      return "border-amber-200 bg-amber-50 text-amber-700"
    case "Rejected":
      return "border-rose-200 bg-rose-50 text-rose-700"
    default:
      return "border-slate-200 bg-slate-100 text-slate-700"
  }
}
