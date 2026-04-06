"use client"

import { ChevronDown, ChevronRight } from "lucide-react"
import { useEffect, useState } from "react"

import type { IUsedVoucher } from "@/lib/api/voucher"
import {
  CardType,
  VoucherStatus,
  getComboSummary,
  getVoucherInitialBalance,
  getVoucherInitialUses,
  getVoucherRemainingBalance,
  getVoucherRemainingUses,
  isVoucherExpired,
} from "@/lib/types/voucher"
import { formatCurrencyVND } from "@/lib/utils/currency"

const formatDateTime = (value?: string | null) => {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return date.toLocaleString("vi-VN")
}

const truncateText = (value?: string | null, maxLength = 96) => {
  if (!value) return null
  if (value.length <= maxLength) return value
  return `${value.slice(0, maxLength - 1)}…`
}

interface VouchersListProps {
  vouchers: IUsedVoucher[]
  isLoading: boolean
  onSelectVoucher?: (voucher: IUsedVoucher) => void
  showUsageMetrics?: boolean
}

interface ServicesListProps {
  services: any[]
  isLoading: boolean
  onSelectOrderId?: (orderId: number, orderCode?: string) => void
}

interface ProductsListProps {
  products: any[]
  isLoading: boolean
  onSelectOrderId?: (orderId: number, orderCode?: string) => void
}

export interface CardUsageHistorySession {
  key: string
  orderId: number
  orderDetailId: number
  orderCode: string
  usedAt?: string | null
  orderStatus?: string | null
  voucherName?: string | null
  voucherCode?: string | null
  usedFieldLabel?: string
  staffNames?: string | null
  usedLabel: string
  serviceSummary?: string | null
  note?: string | null
}

export interface CardUsageHistoryEntry {
  key: string
  voucherName: string
  voucherType: CardType
  voucherTypeLabel: string
  customerVoucherId?: number | null
  remainingText?: string | null
  totalSessions: number
  totalUsedAmount: number
  totalUsedUses: number
  sessions: CardUsageHistorySession[]
}

interface CardUsageHistoryListProps {
  entries: CardUsageHistoryEntry[]
  isLoading: boolean
  onSelectEntry?: (entry: CardUsageHistoryEntry) => void
  onSelectSession?: (session: CardUsageHistorySession) => void
}

interface VoucherFieldProps {
  label: string
  value: string
  valueClassName?: string
}

interface SummaryStatProps {
  label: string
  value: string
  valueClassName?: string
}

const getVoucherTone = (type: CardType) => {
  switch (type) {
    case CardType.ByAmount:
      return {
        badge: "bg-emerald-100 text-emerald-700 border-emerald-200",
        title: "text-emerald-800",
        primary: "text-emerald-700",
        surface: "border-emerald-200 bg-emerald-50/40",
      }
    case CardType.Combo:
      return {
        badge: "bg-violet-100 text-violet-700 border-violet-200",
        title: "text-violet-800",
        primary: "text-violet-700",
        surface: "border-violet-200 bg-violet-50/40",
      }
    default:
      return {
        badge: "bg-amber-100 text-amber-700 border-amber-200",
        title: "text-amber-800",
        primary: "text-amber-700",
        surface: "border-amber-200 bg-amber-50/40",
      }
  }
}

const getVoucherStatusClassName = (
  status?: number | null,
  isExpired?: boolean,
) => {
  if (isExpired) {
    return "border-rose-200 bg-rose-50 text-rose-700"
  }

  switch (status) {
    case VoucherStatus.Active:
      return "border-emerald-200 bg-emerald-50 text-emerald-700"
    case VoucherStatus.Inactive:
      return "border-slate-200 bg-slate-100 text-slate-600"
    default:
      return "border-amber-200 bg-amber-50 text-amber-700"
  }
}

const VoucherField = ({
  label,
  value,
  valueClassName = "",
}: VoucherFieldProps) => (
  <div className="flex min-w-0 items-baseline gap-1">
    <span className="shrink-0 text-[10px] text-slate-500">{label}:</span>
    <span className={`min-w-0 text-[11px] font-medium leading-4 text-slate-800 ${valueClassName}`}>
      {value}
    </span>
  </div>
)

const SummaryStat = ({
  label,
  value,
  valueClassName = "",
}: SummaryStatProps) => (
  <div className="rounded-md border border-slate-200 bg-white px-2 py-1.5">
    <p className="text-[10px] leading-4 text-slate-500">{label}</p>
    <p
      className={`mt-0.5 text-[12px] font-semibold leading-4 text-slate-900 break-words ${valueClassName}`}
      title={value}
    >
      {value}
    </p>
  </div>
)

export function VouchersList({
  vouchers,
  isLoading,
  onSelectVoucher,
  showUsageMetrics = true,
}: VouchersListProps) {
  if (isLoading) {
    return <div className="text-center py-4 text-gray-500 text-sm">Đang tải...</div>
  }
  if (!vouchers.length) {
    return <div className="text-center py-4 text-gray-500 text-sm">Chưa có thẻ dịch vụ nào</div>
  }
  return (
    <div className="space-y-2">
      {vouchers.map((voucher) => {
        const comboSummary = getComboSummary(voucher.combo_items, voucher.services)
        const initialUses = getVoucherInitialUses(voucher)
        const remainingUses = getVoucherRemainingUses(voucher)
        const initialBalance = getVoucherInitialBalance(voucher)
        const remainingBalance = getVoucherRemainingBalance(voucher)
        const tone = getVoucherTone(voucher.type)
        const expired = isVoucherExpired(voucher)
        const statusClassName = getVoucherStatusClassName(voucher.status, expired)
        const statusLabel = expired ? "Hết hạn" : voucher.status_name
        const lastUsedLabel = voucher.last_used_at
          ? formatDateTime(voucher.last_used_at)
          : "Chưa sử dụng"

        return (
          <div
            key={voucher.id}
            className={`rounded-lg border px-2.5 py-2 shadow-[0_1px_4px_rgba(15,23,42,0.05)] ${tone.surface} ${
              onSelectVoucher ? "cursor-pointer transition-colors hover:bg-white/70" : ""
            }`}
            onClick={() => onSelectVoucher?.(voucher)}
            onKeyDown={(event) => {
              if (!onSelectVoucher) return
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                onSelectVoucher(voucher)
              }
            }}
            role={onSelectVoucher ? "button" : undefined}
            tabIndex={onSelectVoucher ? 0 : undefined}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className={`text-[13px] font-semibold leading-5 break-words ${tone.title}`}>
                  {voucher.voucher_name}
                </p>
              </div>

              <div className="flex flex-wrap justify-end gap-1">
                <span className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${tone.badge}`}>
                  {voucher.type_name || "Thẻ dịch vụ"}
                </span>
                {statusLabel && (
                  <span
                    className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-medium ${statusClassName}`}
                  >
                    {statusLabel}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-1.5 grid gap-x-3 gap-y-1 sm:grid-cols-2">
              <VoucherField
                label="Mã"
                value={voucher.code || "-"}
              />
              <VoucherField
                label="HSD"
                value={formatDateTime(voucher.expire_at)}
                valueClassName="text-amber-700"
              />
              {showUsageMetrics ? (
                voucher.type === CardType.Combo && comboSummary.totalItems > 0 ? (
                  <>
                    <VoucherField
                      label="Hạng mục"
                      value={`${comboSummary.remainingItems}/${comboSummary.totalItems} hạng mục`}
                      valueClassName={tone.primary}
                    />
                    <VoucherField
                      label="Số lượt"
                      value={`${comboSummary.remainingQuantity}/${comboSummary.totalQuantity} lượt`}
                      valueClassName="text-emerald-700"
                    />
                  </>
                ) : (
                  <VoucherField
                    label={voucher.type === CardType.ByAmount ? "Số dư" : "Số lượng"}
                    value={
                      voucher.type === CardType.ByAmount
                        ? `${formatCurrencyVND(remainingBalance)} / ${formatCurrencyVND(initialBalance)}`
                        : `${remainingUses}/${initialUses} lần`
                    }
                    valueClassName="text-emerald-700"
                  />
                )
              ) : voucher.type === CardType.ByAmount ? (
                <VoucherField
                  label="Số dư"
                  value={formatCurrencyVND(remainingBalance)}
                  valueClassName="text-emerald-700"
                />
              ) : (
                <>
                  <VoucherField
                    label="Cấp lúc"
                    value={formatDateTime(voucher.issued_at)}
                  />
                  <VoucherField
                    label="Dùng gần nhất"
                    value={lastUsedLabel}
                    valueClassName={voucher.last_used_at ? tone.primary : "text-slate-500"}
                  />
                </>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function ServicesList({
  services,
  isLoading,
  onSelectOrderId,
}: ServicesListProps) {
  if (isLoading) {
    return <div className="text-center py-4 text-gray-500 text-sm">Đang tải...</div>
  }
  if (!services.length) {
    return <div className="text-center py-4 text-gray-500 text-sm">Chưa có dịch vụ nào</div>
  }
  return (
    <>
      {services.map((service, idx) => (
        <div
          key={`service-${idx}`}
          className={`rounded-lg border border-slate-200 bg-white px-2.5 py-2 shadow-[0_1px_0_rgba(17,24,39,0.04)] ${
            service.latestOrderId && onSelectOrderId
              ? "cursor-pointer transition-colors hover:border-violet-200 hover:bg-violet-50/30"
              : ""
          }`}
          onClick={() => {
            if (!service.latestOrderId || !onSelectOrderId) return
            onSelectOrderId(service.latestOrderId, service.latestOrderCode)
          }}
          onKeyDown={(event) => {
            if (!service.latestOrderId || !onSelectOrderId) return
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault()
              onSelectOrderId(service.latestOrderId, service.latestOrderCode)
            }
          }}
          role={service.latestOrderId && onSelectOrderId ? "button" : undefined}
          tabIndex={service.latestOrderId && onSelectOrderId ? 0 : undefined}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="truncate text-[13px] font-semibold text-slate-900">
                  {service.nameSnapshot}
                </p>
                <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  {service.code || "-"}
                </span>
                {service.latestOrderCode && (
                  <span className="inline-flex items-center rounded-md bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700">
                    Đơn gần nhất #{service.latestOrderCode}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-500">
                <span>Lượt: {service.totalQty}</span>
                <span>Đơn: {service.orderCount ?? 0}</span>
                <span>TB: {service.totalQty ? formatCurrencyVND(service.totalAmount / service.totalQty) : "-"}</span>
                <span>Gần nhất: {formatDateTime(service.lastPurchasedAt)}</span>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[13px] font-bold text-emerald-700">
                {formatCurrencyVND(service.totalAmount)}
              </p>
              {service.latestOrderId && onSelectOrderId && (
                <p className="mt-0.5 text-[10px] font-medium text-violet-700">
                  Xem hóa đơn
                </p>
              )}
            </div>
          </div>
        </div>
      ))}
    </>
  )
}

export function ProductsList({
  products,
  isLoading,
  onSelectOrderId,
}: ProductsListProps) {
  if (isLoading) {
    return <div className="text-center py-4 text-gray-500 text-sm">Đang tải...</div>
  }
  if (!products.length) {
    return <div className="text-center py-4 text-gray-500 text-sm">Chưa có sản phẩm nào</div>
  }
  return (
    <>
      {products.map((product, idx) => (
        <div
          key={`product-${idx}`}
          className={`rounded-lg border border-slate-200 bg-white px-2.5 py-2 shadow-[0_1px_0_rgba(17,24,39,0.04)] ${
            product.latestOrderId && onSelectOrderId
              ? "cursor-pointer transition-colors hover:border-sky-200 hover:bg-sky-50/30"
              : ""
          }`}
          onClick={() => {
            if (!product.latestOrderId || !onSelectOrderId) return
            onSelectOrderId(product.latestOrderId, product.latestOrderCode)
          }}
          onKeyDown={(event) => {
            if (!product.latestOrderId || !onSelectOrderId) return
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault()
              onSelectOrderId(product.latestOrderId, product.latestOrderCode)
            }
          }}
          role={product.latestOrderId && onSelectOrderId ? "button" : undefined}
          tabIndex={product.latestOrderId && onSelectOrderId ? 0 : undefined}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="truncate text-[13px] font-semibold text-slate-900">
                  {product.nameSnapshot}
                </p>
                <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  {product.code || "-"}
                </span>
                {product.latestOrderCode && (
                  <span className="inline-flex items-center rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                    Đơn gần nhất #{product.latestOrderCode}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-500">
                <span>SL: {product.totalQty}</span>
                <span>Đơn: {product.orderCount ?? 0}</span>
                <span>TB: {product.totalQty ? formatCurrencyVND(product.totalAmount / product.totalQty) : "-"}</span>
                <span>Gần nhất: {formatDateTime(product.lastPurchasedAt)}</span>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[13px] font-bold text-emerald-700">
                {formatCurrencyVND(product.totalAmount)}
              </p>
              {product.latestOrderId && onSelectOrderId && (
                <p className="mt-0.5 text-[10px] font-medium text-sky-700">
                  Xem hóa đơn
                </p>
              )}
            </div>
          </div>
        </div>
      ))}
    </>
  )
}

export function CardUsageHistoryList({
  entries,
  isLoading,
  onSelectEntry,
  onSelectSession,
}: CardUsageHistoryListProps) {
  const [expandedEntryKey, setExpandedEntryKey] = useState<string | null>(null)

  useEffect(() => {
    if (!expandedEntryKey) return
    if (!entries.some((entry) => entry.key === expandedEntryKey)) {
      setExpandedEntryKey(null)
    }
  }, [entries, expandedEntryKey])

  if (isLoading) {
    return <div className="text-center py-4 text-gray-500 text-sm">Đang tải...</div>
  }

  if (!entries.length) {
    return <div className="text-center py-4 text-gray-500 text-sm">Chưa có lịch sử dùng thẻ</div>
  }

  return (
    <div className="space-y-2">
      {entries.map((entry) => {
        const tone = getVoucherTone(entry.voucherType)
        const isExpanded = expandedEntryKey === entry.key
        const latestSession = entry.sessions[0]
        const totalUsedValue =
          entry.voucherType === CardType.ByAmount
            ? formatCurrencyVND(entry.totalUsedAmount || 0)
            : `${entry.totalUsedUses || 0} lượt`
        const compactSubtitle = entry.remainingText
          ? `Còn lại: ${truncateText(entry.remainingText, 52)}`
          : latestSession?.usedAt
            ? `Lần gần nhất: ${formatDateTime(latestSession.usedAt)}`
            : "Chưa có thông tin sử dụng"

        return (
          <div
            key={entry.key}
            className={`rounded-lg border shadow-[0_1px_4px_rgba(15,23,42,0.05)] ${tone.surface}`}
          >
            <div className="flex items-start justify-between gap-3 px-2.5 py-2">
              <div className="flex w-full min-w-0 items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectEntry?.(entry)}
                  className={`min-w-0 flex-1 text-left ${onSelectEntry ? "cursor-pointer" : ""}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className={`text-[13px] font-semibold leading-5 break-words ${tone.title}`}>
                          {entry.voucherName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${tone.badge}`}>
                            {entry.voucherTypeLabel}
                          </span>
                          {typeof entry.customerVoucherId === "number" && (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] font-medium text-slate-600">
                              Mã thẻ #{entry.customerVoucherId}
                            </span>
                          )}
                        </div>
                        <p
                          className="mt-1.5 text-[10px] leading-4 text-slate-500 break-words"
                          title={entry.remainingText || latestSession?.usedAt || undefined}
                        >
                          {compactSubtitle}
                        </p>
                        {onSelectEntry && (
                          <p className="mt-1.5 text-[10px] font-medium text-sky-600">
                            Xem lịch sử sử dụng thẻ
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </button>

                <div className="shrink-0 text-right">
                  <p className={`text-[13px] font-bold ${tone.primary}`}>{totalUsedValue}</p>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedEntryKey((currentKey) =>
                        currentKey === entry.key ? null : entry.key,
                      )
                    }
                    className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-sky-600 transition-colors hover:border-sky-200 hover:bg-sky-50"
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? (
                      <>
                        Thu gọn
                        <ChevronDown className="h-3 w-3" />
                      </>
                    ) : (
                      <>
                        Xem tóm tắt
                        <ChevronRight className="h-3 w-3" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {isExpanded && (
              <div className="border-t border-white/70 px-2.5 pb-2.5 pt-2">
                <div className="rounded-lg border border-white/80 bg-white/80 px-2 py-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                    Tóm tắt thẻ
                  </p>
                  <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                    <SummaryStat
                      label="Tổng đã dùng"
                      value={totalUsedValue}
                      valueClassName={tone.primary}
                    />
                    <SummaryStat
                      label={entry.remainingText ? "Còn lại" : "Lần gần nhất"}
                      value={
                        entry.remainingText ||
                        formatDateTime(latestSession?.usedAt)
                      }
                      valueClassName={entry.remainingText ? "text-emerald-700" : ""}
                    />
                    <SummaryStat
                      label="Thẻ"
                      value={entry.voucherTypeLabel}
                    />
                  </div>
                </div>

                <div className="mt-1.5 rounded-lg border border-white/80 bg-white/80 px-2 py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                      Danh sách lần sử dụng
                    </p>
                    <p className="text-[10px] font-medium text-slate-500">
                      Click từng dòng để xem chi tiết lần dùng
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-1.5">
                    {entry.sessions.map((session) => (
                      <button
                        key={session.key}
                        type="button"
                        onClick={() => onSelectSession?.(session)}
                        className="group block w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-left transition-colors hover:border-sky-200 hover:bg-sky-50/70"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1">
                              <p className="text-[11px] font-semibold text-slate-800">
                                {formatDateTime(session.usedAt)}
                              </p>
                              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-medium text-slate-600">
                                {session.orderCode}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10px] text-slate-600 break-words">
                              Người thực hiện:{" "}
                              <span className="font-medium text-slate-800">
                                {session.staffNames || "Chưa có thông tin"}
                              </span>
                            </p>
                            {session.serviceSummary && (
                              <p
                                className="mt-0.5 text-[10px] leading-4 text-slate-500 break-words"
                                title={session.serviceSummary}
                              >
                                Hạng mục: {truncateText(session.serviceSummary, 120)}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 text-right">
                            <p className={`text-[11px] font-semibold ${tone.primary}`}>
                              {session.usedLabel}
                            </p>
                            <p className="mt-0.5 text-[10px] font-medium text-sky-600 group-hover:text-sky-700">
                              Xem chi tiết
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
