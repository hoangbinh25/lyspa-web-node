import type { OrderItem, VoucherUsageEntry, VoucherUsageItem } from "@/contexts/reducer"
import { OrderItemType } from "@/lib/types/enum"
import {
  CardType,
  ComboItemType,
  getComboItemName,
  getComboItemRefId,
  normalizeComboItems,
} from "@/lib/types/voucher"
import type { IUsedVoucher } from "@/lib/api/voucher"

export type ServiceCardSelection = {
  id: string
  name: string
  code: string
  type: CardType
  voucherId: number
  customerVoucherId?: number
  remaining: number
  total: number
  row_version?: string
  detail?: any
  serviceId?: number
  serviceName?: string
  comboItemType?: ComboItemType
  sourceVoucherName?: string
  sourceVoucherCode?: string
  employeeIds?: number[]
  employeeNames?: string[]
  quantity?: number
}

export function normalizeUsageEntries(
  entries: Array<{
    customer_voucher_id: number
    row_version?: string
    usage_items: Array<{
      service_id?: number
      qty: number
      service_employee_id?: number
      service_employee_ids?: number[]
    }>
  }>,
  allowMissingServiceId = false,
) {
  return entries
    .map((entry) => ({
      customer_voucher_id: entry.customer_voucher_id,
      row_version: entry.row_version,
      usage_items: entry.usage_items
        .map((item) => ({
          ...(Number.isFinite(item.service_id)
            ? { service_id: item.service_id }
            : {}),
          qty: item.qty,
          ...(typeof item.service_employee_id === "number"
            ? { service_employee_id: item.service_employee_id }
            : {}),
          ...(Array.isArray(item.service_employee_ids) && item.service_employee_ids.length
            ? { service_employee_ids: item.service_employee_ids }
            : {}),
        }))
        .filter((item) => allowMissingServiceId || Number.isFinite(item.service_id))
        .sort(
          (a, b) =>
            String(Number.isFinite(a.service_id) ? a.service_id : "").localeCompare(
              String(Number.isFinite(b.service_id) ? b.service_id : ""),
            ) || a.qty - b.qty,
        ),
    }))
    .sort((a, b) => a.customer_voucher_id - b.customer_voucher_id)
}

export function processSelectedCards(
  selectedCards: ServiceCardSelection[],
  timesMap: Map<number, any>,
  comboMap: Map<number, any>,
) {
  const vouchersToAdd: any[] = []
  const touchedTimes = new Set<number>()
  const touchedTimeItems = new Set<string>()
  const touchedCombo = new Set<string>()

  selectedCards.forEach((card) => {
    const customerVoucherId =
      card.customerVoucherId ??
      (typeof card.detail?.id === "number" ? card.detail.id : Number(card.id))
    if (!Number.isFinite(customerVoucherId)) return
    const rowVersion = card.row_version ?? card.detail?.row_version ?? card.detail?.rowVersion

    if (card.type === CardType.ByAmount) {
      return
    }

    const map = card.type === CardType.Combo ? comboMap : timesMap
    const entry = map.get(customerVoucherId) ?? {
      customer_voucher_id: customerVoucherId,
      ...(rowVersion ? { row_version: rowVersion } : {}),
      usage_items: [] as any[],
      voucher_id: card.voucherId,
      voucher_name: card.sourceVoucherName || card.detail?.voucher_name || card.name,
      voucher_code: card.sourceVoucherCode || card.detail?.code || card.code,
    }

    if (card.type === CardType.Combo && (!card.serviceId || !Number.isFinite(card.serviceId))) {
      return
    }

    const matchServiceId = typeof card.serviceId === "number" ? card.serviceId : undefined
    const comboItemType =
      typeof card.comboItemType === "number"
        ? card.comboItemType
        : ComboItemType.Service
    const employeeIds = Array.isArray(card.employeeIds)
      ? card.employeeIds.filter((id) => typeof id === "number")
      : []
    const employeeNames = Array.isArray(card.employeeNames)
      ? card.employeeNames.filter((name) => Boolean(name))
      : []

    if (card.type === CardType.Combo) {
      if (Number.isFinite(card.serviceId)) {
        touchedCombo.add(`${customerVoucherId}:${comboItemType}:${card.serviceId}`)
      }
    } else {
      touchedTimes.add(customerVoucherId)
      const serviceKey = Number.isFinite(card.serviceId) ? String(card.serviceId) : "default"
      touchedTimeItems.add(`${customerVoucherId}:${serviceKey}`)
    }

    const usageItem = matchServiceId
      ? entry.usage_items.find((item: any) =>
          card.type === CardType.Combo
            ? item.service_id === matchServiceId &&
              (item.item_type ?? ComboItemType.Service) === comboItemType
            : item.service_id === matchServiceId,
        )
      : entry.usage_items.find((item: any) => typeof item.service_id !== "number")
    if (usageItem) {
      usageItem.qty = card.quantity ?? 1
      if (card.type === CardType.Combo) {
        usageItem.item_type = comboItemType
      }
      if (employeeIds.length) {
        usageItem.service_employee_ids = employeeIds
        usageItem.service_employee_id = employeeIds[0]
      } else {
        delete usageItem.service_employee_ids
        delete usageItem.service_employee_id
      }
      if (employeeNames.length) {
        usageItem.service_employee_names = employeeNames
        usageItem.service_employee_name = employeeNames[0]
      } else {
        delete usageItem.service_employee_names
        delete usageItem.service_employee_name
      }
      if (card.serviceName) {
        usageItem.service_name = card.serviceName
      }
    } else {
      entry.usage_items.push({
        ...(matchServiceId ? { service_id: matchServiceId } : {}),
        ...(card.type === CardType.Combo ? { item_type: comboItemType } : {}),
        qty: card.quantity ?? 1,
        service_name: card.serviceName,
        ...(employeeIds.length
          ? {
              service_employee_ids: employeeIds,
              service_employee_id: employeeIds[0],
            }
          : {}),
        ...(employeeNames.length
          ? {
              service_employee_names: employeeNames,
              service_employee_name: employeeNames[0],
            }
          : {}),
      })
    }

    map.set(customerVoucherId, entry)

    if (card.detail) {
      vouchersToAdd.push({
        voucher_id: card.voucherId,
        customer_voucher_id: customerVoucherId,
        row_version: rowVersion,
        detail: card.detail,
      })
    }
  })

  return { vouchersToAdd, touchedTimes, touchedTimeItems, touchedCombo }
}

export function pruneUntouchedEntries(
  timesMap: Map<number, any>,
  comboMap: Map<number, any>,
  touchedTimes: Set<number>,
  touchedTimeItems: Set<string>,
  touchedCombo: Set<string>,
) {
  timesMap.forEach((entry, id) => {
    if (!touchedTimes.has(id)) {
      timesMap.delete(id)
      return
    }
    const filteredItems = entry.usage_items.filter((item: any) => {
      const serviceKey = Number.isFinite(item.service_id) ? String(item.service_id) : "default"
      return touchedTimeItems.has(`${id}:${serviceKey}`)
    })
    if (filteredItems.length) {
      entry.usage_items = filteredItems
    } else {
      timesMap.delete(id)
    }
  })

  comboMap.forEach((entry, id) => {
    const filteredItems = entry.usage_items.filter((item: any) => {
      if (!Number.isFinite(item.service_id)) return false
      const key = `${id}:${item.item_type ?? ComboItemType.Service}:${item.service_id}`
      return touchedCombo.has(key)
    })
    if (filteredItems.length) {
      entry.usage_items = filteredItems
    } else {
      comboMap.delete(id)
    }
  })
}

export function buildPayloadComponents(timesMap: Map<number, any>, comboMap: Map<number, any>) {
  const timesEntries = Array.from(timesMap.values())
    .map((entry) => ({
      customer_voucher_id: entry.customer_voucher_id,
      ...(entry.row_version ? { row_version: entry.row_version } : {}),
      usage_items: entry.usage_items
        .filter((item: any) => item.qty > 0)
        .map((item: any) => ({
          ...(Number.isFinite(item.service_id) ? { service_id: item.service_id } : {}),
          qty: item.qty,
          ...(typeof item.service_employee_id === "number"
            ? { service_employee_id: item.service_employee_id }
            : {}),
          ...(Array.isArray(item.service_employee_ids) && item.service_employee_ids.length
            ? { service_employee_ids: item.service_employee_ids }
            : {}),
        })),
    }))
    .filter((entry) => entry.usage_items.length > 0)

  const normalizedTimes = normalizeUsageEntries(timesEntries, true)

  const comboEntries = Array.from(comboMap.values())
    .map((entry) => ({
      customer_voucher_id: entry.customer_voucher_id,
      ...(entry.row_version ? { row_version: entry.row_version } : {}),
      usage_items: entry.usage_items
        .filter((item: any) => Number.isFinite(item.service_id) && item.qty > 0)
        .map((item: any) => ({
          service_id: item.service_id,
          qty: item.qty,
          ...(typeof item.service_employee_id === "number"
            ? { service_employee_id: item.service_employee_id }
            : {}),
          ...(Array.isArray(item.service_employee_ids) && item.service_employee_ids.length
            ? { service_employee_ids: item.service_employee_ids }
            : {}),
        })),
    }))
    .filter((entry) => entry.usage_items.length > 0)

  const normalizedCombo = normalizeUsageEntries(comboEntries)

  const voucherInforPayload = {
    ...(normalizedTimes.length ? { times: normalizedTimes } : {}),
    ...(normalizedCombo.length ? { combo: normalizedCombo } : {}),
  }

  return { normalizedTimes, normalizedCombo, voucherInforPayload }
}

type UsageMetadataItem = (VoucherUsageItem & { item_type?: ComboItemType }) & Record<string, any>
type UsageMetadataEntry = Omit<VoucherUsageEntry, "usage_items"> & {
  usage_items: UsageMetadataItem[]
} & Record<string, any>

const resolveUsageMetadataKey = (serviceId: unknown, itemType?: unknown) =>
  Number.isFinite(serviceId)
    ? `${typeof itemType === "number" ? itemType : ComboItemType.Service}:${Number(serviceId)}`
    : "__default__"

const resolveVoucherUsageItemName = (
  detail: IUsedVoucher | undefined,
  serviceId: unknown,
) => {
  if (!detail || !Number.isFinite(serviceId)) return undefined

  const normalizedServiceId = Number(serviceId)
  const matchedService = normalizeComboItems(
    detail.combo_items,
    detail.services,
  ).find((service) => getComboItemRefId(service) === normalizedServiceId)

  return matchedService ? getComboItemName(matchedService) : undefined
}

const pickMeaningfulNumber = (serverValue: unknown, localValue: unknown) => {
  if (typeof serverValue === "number") return serverValue
  if (typeof localValue === "number") return localValue
  return undefined
}

const pickMeaningfulString = (serverValue: unknown, localValue: unknown) => {
  if (typeof serverValue === "string" && serverValue.trim()) return serverValue
  if (typeof localValue === "string" && localValue.trim()) return localValue
  return undefined
}

const pickMeaningfulStringArray = (serverValue: unknown, localValue: unknown) => {
  const normalizedServer = Array.isArray(serverValue)
    ? serverValue.filter((value): value is string => typeof value === "string" && Boolean(value.trim()))
    : []
  if (normalizedServer.length) return normalizedServer

  const normalizedLocal = Array.isArray(localValue)
    ? localValue.filter((value): value is string => typeof value === "string" && Boolean(value.trim()))
    : []
  return normalizedLocal.length ? normalizedLocal : undefined
}

const pickMeaningfulNumberArray = (serverValue: unknown, localValue: unknown) => {
  const normalizedServer = Array.isArray(serverValue)
    ? serverValue.filter((value): value is number => typeof value === "number")
    : []
  if (normalizedServer.length) return normalizedServer

  const normalizedLocal = Array.isArray(localValue)
    ? localValue.filter((value): value is number => typeof value === "number")
    : []
  return normalizedLocal.length ? normalizedLocal : undefined
}

export function mergeUsageEntriesWithLocalMetadata(
  serverEntries: UsageMetadataEntry[],
  localEntries: UsageMetadataEntry[],
) {
  const localEntryMap = new Map<number, UsageMetadataEntry>(
    (Array.isArray(localEntries) ? localEntries : []).map((entry) => [
      entry.customer_voucher_id,
      entry,
    ]),
  )

  return (Array.isArray(serverEntries) ? serverEntries : []).map((entry) => {
    const localEntry = localEntryMap.get(entry.customer_voucher_id)
    if (!localEntry) return entry

    const localUsageMap = new Map<number | string, UsageMetadataItem>(
      (Array.isArray(localEntry.usage_items) ? localEntry.usage_items : []).map((item) => [
        resolveUsageMetadataKey(item?.service_id, item?.item_type),
        item,
      ]),
    )

    const mergedUsageItems = (Array.isArray(entry.usage_items) ? entry.usage_items : []).map(
      (item): UsageMetadataItem => {
        const localItem = localUsageMap.get(
          resolveUsageMetadataKey(item?.service_id, item?.item_type),
        )
        if (!localItem) return item

        const itemType = pickMeaningfulNumber(item.item_type, localItem.item_type)
        const serviceEmployeeIds = pickMeaningfulNumberArray(
          item.service_employee_ids,
          localItem.service_employee_ids,
        )
        const serviceEmployeeNames = pickMeaningfulStringArray(
          item.service_employee_names,
          localItem.service_employee_names,
        )
        const serviceEmployeeId = pickMeaningfulNumber(
          item.service_employee_id,
          localItem.service_employee_id,
        )
        const serviceEmployeeName = pickMeaningfulString(
          item.service_employee_name,
          localItem.service_employee_name,
        )
        const serviceName = pickMeaningfulString(item.service_name, localItem.service_name)

        return {
          ...localItem,
          ...item,
          ...(typeof itemType === "number" ? { item_type: itemType } : {}),
          ...(typeof serviceEmployeeId === "number"
            ? { service_employee_id: serviceEmployeeId }
            : {}),
          ...(serviceEmployeeIds?.length
            ? { service_employee_ids: serviceEmployeeIds }
            : {}),
          ...(serviceEmployeeName ? { service_employee_name: serviceEmployeeName } : {}),
          ...(serviceEmployeeNames?.length
            ? { service_employee_names: serviceEmployeeNames }
            : {}),
          ...(serviceName ? { service_name: serviceName } : {}),
        }
      },
    )

    return {
      ...localEntry,
      ...entry,
      usage_items: mergedUsageItems,
    }
  })
}

export function validateMissingEmployees(
  _normalizedTimes: any[],
  comboEntries: any[],
  _touchedTimes: Set<number>,
  _touchedTimeItems: Set<string>,
  touchedCombo: Set<string>,
) {
  const missingEmployees: string[] = []

  comboEntries.forEach((entry) => {
    entry.usage_items.forEach((item: any) => {
      const key = `${entry.customer_voucher_id}:${item.item_type ?? ComboItemType.Service}:${item.service_id ?? ""}`
      if (!touchedCombo.has(key)) return
      if ((item.item_type ?? ComboItemType.Service) !== ComboItemType.Service) {
        return
      }
      const hasIds = Array.isArray(item.service_employee_ids) && item.service_employee_ids.length > 0
      const hasId = typeof item.service_employee_id === "number"
      if (!hasIds && !hasId) {
        missingEmployees.push(key)
      }
    })
  })
  return missingEmployees
}

const buildUsageItemId = (voucherId: number, serviceId?: number | null) => {
  const base = Number.isFinite(voucherId) ? Number(voucherId) : 0
  const suffix = Number.isFinite(serviceId) ? Number(serviceId) : 0
  return base * 10000 + suffix
}

export function buildUsageOrderItems(
  voucherInfor: {
    times: any[]
    combo: any[]
  },
  voucherDetails: { voucher_id: number; customer_voucher_id?: number; detail: IUsedVoucher }[],
  customerVoucherMap?: Map<number, IUsedVoucher>,
) {
  const items: OrderItem[] = []

  const findDetail = (customerVoucherId: number) => {
    const fromCustomer = customerVoucherMap?.get(customerVoucherId)
    if (fromCustomer) return fromCustomer
    const fromVoucherState = voucherDetails.find(
      (entry) => entry.customer_voucher_id === customerVoucherId || entry.detail?.id === customerVoucherId,
    )
    return fromVoucherState?.detail
  }

  voucherInfor.times.forEach((entry) => {
    const detail = findDetail(entry.customer_voucher_id)
    const voucherName = entry.voucher_name || detail?.voucher_name || "Thẻ dịch vụ"
    const voucherCode = entry.voucher_code || detail?.code || ""
    const voucherType = detail?.type
    if (!entry.usage_items || entry.usage_items.length === 0) {
      items.push({
        id: buildUsageItemId(entry.customer_voucher_id, null),
        name: voucherName,
        price: 0,
        quantity: 1,
        type: OrderItemType.Voucher,
        voucherId: detail?.voucher_id ?? entry.voucher_id,
        code: voucherCode,
        sourceVoucherId: entry.customer_voucher_id,
        sourceVoucherName: voucherName,
        sourceVoucherCode: voucherCode,
        voucherType,
      })
      return
    }
    entry.usage_items.forEach((item: any) => {
      const name =
        resolveVoucherUsageItemName(detail, item.service_id) ||
        item.service_name ||
        voucherName
      items.push({
        id: buildUsageItemId(entry.customer_voucher_id, item.service_id ?? null),
        name,
        price: 0,
        quantity: item.qty,
        type: OrderItemType.Voucher,
        voucherId: detail?.voucher_id ?? entry.voucher_id,
        code: voucherCode,
        sourceVoucherId: entry.customer_voucher_id,
        sourceVoucherName: voucherName,
        sourceVoucherCode: voucherCode,
        sourceServiceId: item.service_id,
        serviceEmployeeIds: item.service_employee_ids,
        serviceEmployeeId: item.service_employee_id,
        serviceEmployeeNames: item.service_employee_names,
        serviceEmployeeName: item.service_employee_name,
        voucherType,
      })
    })
  })

  voucherInfor.combo.forEach((entry) => {
    const detail = findDetail(entry.customer_voucher_id)
    const voucherName = entry.voucher_name || detail?.voucher_name || "Thẻ dịch vụ"
    const voucherCode = entry.voucher_code || detail?.code || ""
    const voucherType = detail?.type
    if (!entry.usage_items || entry.usage_items.length === 0) {
      items.push({
        id: buildUsageItemId(entry.customer_voucher_id, null),
        name: voucherName,
        price: 0,
        quantity: 1,
        type: OrderItemType.Voucher,
        voucherId: detail?.voucher_id ?? entry.voucher_id,
        code: voucherCode,
        sourceVoucherId: entry.customer_voucher_id,
        sourceVoucherName: voucherName,
        sourceVoucherCode: voucherCode,
        voucherType,
      })
      return
    }
    entry.usage_items.forEach((item: any) => {
      if (!Number.isFinite(item.service_id)) return
      const name =
        resolveVoucherUsageItemName(detail, item.service_id) ||
        item.service_name ||
        voucherName
      items.push({
        id: buildUsageItemId(entry.customer_voucher_id, item.service_id),
        name,
        price: 0,
        quantity: item.qty,
        type: OrderItemType.Voucher,
        voucherId: detail?.voucher_id ?? entry.voucher_id,
        code: voucherCode,
        sourceVoucherId: entry.customer_voucher_id,
        sourceVoucherName: voucherName,
        sourceVoucherCode: voucherCode,
        sourceServiceId: item.service_id,
        serviceEmployeeIds: item.service_employee_ids,
        serviceEmployeeId: item.service_employee_id,
        serviceEmployeeNames: item.service_employee_names,
        serviceEmployeeName: item.service_employee_name,
        voucherType,
      })
    })
  })

  return items
}
