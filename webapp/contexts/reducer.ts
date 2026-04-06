"use client"

import type { IUsedVoucher } from "@/lib/api/voucher"
import { DebtStatus, OrderItemType, PaymentMethod, PaymentStatus } from "@/lib/types/enum"
import { CardType } from "@/lib/types/voucher"
import { type Dispatch, useMemo, useReducer } from "react"

export interface OrderItem {
  id: number
  name: string
  price: number
  quantity: number
  type: OrderItemType
  voucherId?: number
  discountAmount?: number
  discountPercent?: number
  originalPrice?: number
  code?: string
  isAssignedVoucher?: boolean
  customerVoucherId?: number
  voucherRowVersion?: string
  voucherType?: CardType
  orderDetailId?: number
  sourceVoucherId?: number
  sourceVoucherName?: string
  sourceVoucherCode?: string
  sourceServiceId?: number
  // Employee assignments for commission tracking
  serviceEmployeeId?: number // Required for services and voucher usage
  serviceEmployeeIds?: number[] // For multiple employee assignment
  serviceEmployeeName?: string
  serviceEmployeeNames?: string[]
  consultantId?: number
  consultantName?: string
  salesId?: number
  salesName?: string
  referralId?: number
  referralName?: string
}

export type VoucherUsageItem = {
  service_id?: number
  qty: number
  service_employee_id?: number
  service_employee_ids?: number[]
  service_employee_name?: string
  service_employee_names?: string[]
  service_name?: string
}

export type VoucherUsageEntry = {
  customer_voucher_id: number
  row_version?: string
  usage_items: VoucherUsageItem[]
  voucher_id?: number
  voucher_name?: string
  voucher_code?: string
}

export type VoucherMoneyEntry = {
  customer_voucher_id: number
  row_version?: string
  amount?: number
  voucher_id?: number
  voucher_name?: string
  voucher_code?: string
}

export function getVoucherDetailForItem(
  item: OrderItem,
  vouchers: IOrderData["voucher"],
) {
  if (item.type !== OrderItemType.Voucher) return null
  const details = vouchers.map((voucher) => voucher.detail).filter(Boolean)
  if (!details.length) return null
  if (item.code) {
    const matchByCode = details.find((detail) => detail.code && detail.code === item.code)
    if (matchByCode) return matchByCode
  }
  return details.find((detail) => detail.voucher_name === item.name) ?? null
}

export interface IOrderData {
  customer: {
    id: number
    name: string
    phone_number: string
    address: string
    tier: string
    points: number
    code: string
    debt: number
  }
  voucher: {
    voucher_id: number
    customer_voucher_id?: number
    row_version?: string
    detail: IUsedVoucher
  }[]
  voucher_infor: {
    money: VoucherMoneyEntry[]
    times: VoucherUsageEntry[]
    combo: VoucherUsageEntry[]
  }
  branch_id: number
  order: {
    code: string
    id: number
    row_version?: string
    cashier_name?: string
    subtotal?: number
    line_discount_total?: number
    order_discount_total?: number
    coupon_code?: string
    coupon_discount_total?: number
    line_discount_rate?: number
    order_discount_rate?: number
    money_card_reduce?: number
    tax_total?: number
    fee_total?: number
    grand_total: number
    paid_total: number
    note?: string | null
    created_at?: string
    updated_at?: string
  }
  items: OrderItem[]
  payments: {
    method: PaymentMethod
    ref_code: string
    payment_status: PaymentStatus
    debt_status: DebtStatus
    receiver_branch_id?: number
    receiver_branch_bank_account_id?: number
    receiver_bank_name?: string
    receiver_account_number?: string
    receiver_account_name?: string
    transfer_at?: string
    note?: string
    additional_payments?: {
      method: PaymentMethod
      amount: number
      ref_code?: string
      receiver_branch_id?: number
      receiver_branch_bank_account_id?: number
      receiver_bank_name?: string
      receiver_account_number?: string
      receiver_account_name?: string
      transfer_at?: string
    }[]
  }
}

export const initialOrderState: IOrderData = {
  customer: {
    id: 0,
    name: "",
    phone_number: "",
    address: "",
    tier: "",
    points: 0,
    code: "",
    debt: 0,
  },
  // Áp dụng thẻ ở đây
  voucher: [],
  voucher_infor: {
    money: [],
    times: [],
    combo: [],
  },
  branch_id: 0,
  order: {
    code: "",
    id: 0,
    row_version: "",
    cashier_name: "",
    subtotal: 0,
    line_discount_total: 0,
    order_discount_total: 0,
    coupon_code: "",
    coupon_discount_total: 0,
    line_discount_rate: 0,
    order_discount_rate: 0,
    money_card_reduce: 0,
    tax_total: 0,
    fee_total: 0,
    grand_total: 0,
    paid_total: 0,
    note: null,
    created_at: "",
    updated_at: "",
  },
  items: [],
  payments: {
    method: PaymentMethod.Cash,
    ref_code: "",
    payment_status: PaymentStatus.Unpaid,
    debt_status: DebtStatus.No,
    receiver_branch_id: undefined,
    receiver_branch_bank_account_id: undefined,
    receiver_bank_name: "",
    receiver_account_number: "",
    receiver_account_name: "",
    transfer_at: "",
    note: "",
    additional_payments: [],
  },
}

// ==== Actions ====
type Action =
  | { type: "HYDRATE"; payload: IOrderData }
  | { type: "RESET" }
  | { type: "SET_BRANCH"; payload: number }
  | { type: "CUSTOMER_PATCH"; payload: Partial<IOrderData["customer"]> }
  | { type: "ORDER_PATCH"; payload: Partial<IOrderData["order"]> }
  | { type: "PAYMENTS_PATCH"; payload: Partial<IOrderData["payments"]> }
  | { type: "ITEMS_SET"; payload: OrderItem[] }
  | { type: "ITEM_ADD"; payload: OrderItem; atIndex?: number }
  | { type: "ITEM_UPDATE_BY_INDEX"; index: number; payload: Partial<OrderItem> }
  | {
    type: "ITEM_UPDATE_BY_ID"
    id: string | number
    payload: Partial<OrderItem>
  }
  | { type: "ITEM_REMOVE_BY_INDEX"; index: number }
  | { type: "ITEM_REMOVE_BY_ID"; id: string | number }
  | { type: "ADD_VOUCHER"; payload: IOrderData["voucher"] }
  | { type: "REMOVE_VOUCHER"; payload: { voucher_id: number } }
  | { type: "VOUCHER_INFOR_PATCH"; payload: Partial<IOrderData["voucher_infor"]> }

const normalizeIdentifier = (value: string | number | undefined) => {
  if (value === undefined || value === null) return null
  return String(value)
}

const findItemIndexByIdentifier = (items: OrderItem[], id: string | number) => {
  const identifier = normalizeIdentifier(id)
  if (!identifier) return -1

  const orderDetailIndex = items.findIndex(
    (item) => normalizeIdentifier(item.orderDetailId) === identifier,
  )
  if (orderDetailIndex !== -1) return orderDetailIndex

  return items.findIndex((item) => normalizeIdentifier(item.id) === identifier)
}

const removeItemsByIdentifier = (items: OrderItem[], id: string | number) => {
  const identifier = normalizeIdentifier(id)
  if (!identifier) return items

  const hasOrderDetailMatch = items.some(
    (item) => normalizeIdentifier(item.orderDetailId) === identifier,
  )

  if (hasOrderDetailMatch) {
    return items.filter(
      (item) => normalizeIdentifier(item.orderDetailId) !== identifier,
    )
  }

  return items.filter((item) => normalizeIdentifier(item.id) !== identifier)
}

// ==== Reducer thuần ====
export function orderReducer(state: IOrderData, action: Action): IOrderData {
  switch (action.type) {
    case "HYDRATE":
      return structuredClone ? structuredClone(action.payload) : JSON.parse(JSON.stringify(action.payload))
    case "RESET":
      return initialOrderState
    case "SET_BRANCH":
      return { ...state, branch_id: action.payload }

    case "CUSTOMER_PATCH":
      return { ...state, customer: { ...state.customer, ...action.payload } }

    case "ORDER_PATCH":
      return { ...state, order: { ...state.order, ...action.payload } }

    case "PAYMENTS_PATCH":
      return { ...state, payments: { ...state.payments, ...action.payload } }

    case "ITEMS_SET":
      return { ...state, items: action.payload.slice() }

    case "ITEM_ADD": {
      const items = state.items.slice()
      if (typeof action.atIndex === "number") items.splice(action.atIndex, 0, action.payload)
      else items.push(action.payload)
      return { ...state, items }
    }

    case "ITEM_UPDATE_BY_INDEX": {
      const { index, payload } = action
      if (index < 0 || index >= state.items.length) return state
      const items = state.items.slice()
      items[index] = { ...items[index], ...payload }
      return { ...state, items }
    }

    case "ITEM_UPDATE_BY_ID": {
      const idx = findItemIndexByIdentifier(state.items, action.id)
      if (idx === -1) return state
      const items = state.items.slice()
      items[idx] = { ...items[idx], ...action.payload }
      return { ...state, items }
    }

    case "ITEM_REMOVE_BY_INDEX": {
      if (action.index < 0 || action.index >= state.items.length) return state
      const items = state.items.slice()
      items.splice(action.index, 1)
      return { ...state, items }
    }

    case "ITEM_REMOVE_BY_ID": {
      const items = removeItemsByIdentifier(state.items, action.id)
      return { ...state, items }
    }

    case "ADD_VOUCHER": {
      // Kiểm tra xem voucher đã tồn tại chưa, nếu chưa thì thêm mới
      if (!action.payload) return state // Kiểm tra nếu payload là undefined
      const nextVoucher = Array.isArray(action.payload)
        ? action.payload
        : [action.payload]
      const voucherById = new Map(
        state.voucher.map((v) => [
          v.customer_voucher_id ?? v.detail?.id ?? v.voucher_id,
          v,
        ]),
      )
      nextVoucher.forEach((voucher) => {
        const key = voucher.customer_voucher_id ?? voucher.detail?.id ?? voucher.voucher_id
        voucherById.set(key, voucher)
      })
      return {
        ...state,
        voucher: Array.from(voucherById.values()),
      }
    }

    case "REMOVE_VOUCHER": {
      return {
        ...state,
        voucher: state.voucher.filter((v) => v.voucher_id !== action.payload.voucher_id),
      }
    }

    case "VOUCHER_INFOR_PATCH": {
      return {
        ...state,
        voucher_infor: { ...state.voucher_infor, ...action.payload },
      }
    }
    default:
      return state
  }
}

// ==== Action helpers (tiện dùng) ====
export const OrderActions = {
  hydrate: (payload: IOrderData): Action => ({ type: "HYDRATE", payload }),
  reset: (): Action => ({ type: "RESET" }),
  setBranch: (id: number): Action => ({ type: "SET_BRANCH", payload: id }),

  customerPatch: (p: Partial<IOrderData["customer"]>): Action => ({
    type: "CUSTOMER_PATCH",
    payload: p,
  }),
  orderPatch: (p: Partial<IOrderData["order"]>): Action => ({
    type: "ORDER_PATCH",
    payload: p,
  }),
  paymentsPatch: (p: Partial<IOrderData["payments"]>): Action => ({
    type: "PAYMENTS_PATCH",
    payload: p,
  }),

  itemsSet: (arr: OrderItem[]): Action => ({ type: "ITEMS_SET", payload: arr }),
  itemAdd: (item: OrderItem, atIndex?: number): Action => ({
    type: "ITEM_ADD",
    payload: item,
    atIndex,
  }),
  itemUpdateByIndex: (index: number, p: Partial<OrderItem>): Action => ({
    type: "ITEM_UPDATE_BY_INDEX",
    index,
    payload: p,
  }),
  itemUpdateById: (id: string | number, p: Partial<OrderItem>): Action => ({
    type: "ITEM_UPDATE_BY_ID",
    id,
    payload: p,
  }),
  itemRemoveByIndex: (index: number): Action => ({
    type: "ITEM_REMOVE_BY_INDEX",
    index,
  }),
  itemRemoveById: (id: string | number): Action => ({
    type: "ITEM_REMOVE_BY_ID",
    id,
  }),

  addVoucher: (p: IOrderData["voucher"]): Action => ({
    type: "ADD_VOUCHER",
    payload: p,
  }),

  removeVoucher: (voucher_id: number): Action => ({
    type: "REMOVE_VOUCHER",
    payload: { voucher_id },
  }),

  voucherInforPatch: (p: Partial<IOrderData["voucher_infor"]>): Action => ({
    type: "VOUCHER_INFOR_PATCH",
    payload: p,
  }),
}

// 3) helper làm tròn VND
const roundVND = (n: number | undefined) => Math.round(n ?? 0)

const ITEM_MUTATION_ACTION_TYPES = new Set<Action["type"]>([
  "ITEMS_SET",
  "ITEM_ADD",
  "ITEM_UPDATE_BY_INDEX",
  "ITEM_UPDATE_BY_ID",
  "ITEM_REMOVE_BY_INDEX",
  "ITEM_REMOVE_BY_ID",
])

// 4) Hàm tính toán lại tổng
function recalc(next: IOrderData, action?: Action): IOrderData {
  const subtotal = roundVND(next.items?.reduce((sum, it) => sum + (it.price || 0) * (it.quantity || 0), 0))

  const lineRate = next.order.line_discount_rate ?? 0 // %
  const orderRate = next.order.order_discount_rate ?? 0 // %

  const hasItemDiscount = next.items.some(
    (item) =>
      typeof item.discountAmount === "number" ||
      typeof item.discountPercent === "number",
  )
  const lineDiscountByItems = roundVND(
    next.items.reduce((sum, item) => {
      const lineTotal = (item.price || 0) * (item.quantity || 0)
      if (typeof item.discountAmount === "number") {
        return sum + item.discountAmount
      }
      if (typeof item.discountPercent === "number") {
        return sum + (lineTotal * item.discountPercent) / 100
      }
      return sum
    }, 0),
  )
  const explicitLineDiscount = roundVND(next.order.line_discount_total ?? 0)
  const shouldRecalculateLineDiscountFromItems =
    hasItemDiscount ||
    (action ? ITEM_MUTATION_ACTION_TYPES.has(action.type) : false)
  const lineDiscount = hasItemDiscount
    ? lineDiscountByItems
    : shouldRecalculateLineDiscountFromItems
      ? lineDiscountByItems
    : lineRate > 0
      ? roundVND((subtotal * lineRate) / 100)
      : explicitLineDiscount
  const explicitOrderDiscount = roundVND(next.order.order_discount_total ?? 0)
  // Đơn hàng giảm theo % phải tính trên phần còn lại sau khi đã trừ giảm theo dòng
  const baseAfterLineDiscount = Math.max(0, subtotal - lineDiscount)
  const orderDiscount = orderRate > 0 ? roundVND((baseAfterLineDiscount * orderRate) / 100) : explicitOrderDiscount
  const couponDiscount = roundVND(next.order.coupon_discount_total ?? 0)

  const tax = roundVND(next.order.tax_total ?? 0) // nếu bạn tính thuế theo % thì chuyển tương tự
  const fee = roundVND(next.order.fee_total ?? 0)

  const grand = Math.max(0, roundVND(subtotal - lineDiscount - orderDiscount - couponDiscount + tax + fee))

  return {
    ...next,
    order: {
      ...next.order,
      subtotal,
      line_discount_total: lineDiscount,
      order_discount_total: orderDiscount,
      coupon_discount_total: couponDiscount,
      tax_total: tax,
      fee_total: fee,
      grand_total: grand,
    },
  }
}

// 5) Meta-reducer: quấn reducer gốc để luôn tính lại sau mỗi action
function withRecalc(base: typeof orderReducer) {
  return (state: IOrderData, action: Action): IOrderData => {
    const next = base(state, action)
    // chỉ recalc khi có thay đổi liên quan; ở đây recalc mọi action cho đơn giản & an toàn
    return recalc(next, action)
  }
}

// ==== Hook tổng hợp: trả state + dispatch + helpers đã bind ====
export function useOrderFormReducer(initial?: Partial<IOrderData>) {
  const [state, dispatch] = useReducer(
    withRecalc(orderReducer), // 👈 dùng meta-reducer
    { ...initialOrderState, ...initial },
  )

  const actions = useMemo(() => {
    const bind =
      <T extends any[]>(fn: (...args: T) => Action) =>
        (...args: T) =>
          dispatch(fn(...args))
    return {
      hydrate: bind(OrderActions.hydrate),
      reset: bind(OrderActions.reset),
      setBranch: bind(OrderActions.setBranch),

      customerPatch: bind(OrderActions.customerPatch),
      orderPatch: bind(OrderActions.orderPatch), // có thể patch line_discount_rate / order_discount_rate tại đây
      paymentsPatch: bind(OrderActions.paymentsPatch),

      itemsSet: bind(OrderActions.itemsSet),
      itemAdd: bind(OrderActions.itemAdd),
      itemUpdateByIndex: bind(OrderActions.itemUpdateByIndex),
      itemUpdateById: bind(OrderActions.itemUpdateById),
      itemRemoveByIndex: bind(OrderActions.itemRemoveByIndex),
      itemRemoveById: bind(OrderActions.itemRemoveById),

      addVoucher: bind(OrderActions.addVoucher),
      voucherInforPatch: bind(OrderActions.voucherInforPatch),
      _dispatch: dispatch as Dispatch<Action>,
    }
  }, [])

  return { state, dispatch, ...actions }
}

export function transformOrderDataToApiFormat(state: IOrderData) {
  const vouchers = Array.isArray(state.voucher) ? state.voucher : []
  const voucher_infor = {
    ...(state.voucher_infor.money.length
      ? {
          money: state.voucher_infor.money
            .filter((entry) => Number.isFinite(entry.customer_voucher_id))
            .map((entry) => ({
              customer_voucher_id: entry.customer_voucher_id,
              ...(entry.row_version ? { row_version: entry.row_version } : {}),
              ...(typeof entry.amount === "number" ? { amount: entry.amount } : {}),
            })),
        }
      : {}),
    ...(state.voucher_infor.times.length
      ? {
          times: state.voucher_infor.times
            .filter((entry) => Number.isFinite(entry.customer_voucher_id))
            .map((entry) => ({
              customer_voucher_id: entry.customer_voucher_id,
              ...(entry.row_version ? { row_version: entry.row_version } : {}),
              usage_items: entry.usage_items
                .filter((item) => item.qty > 0)
                .map((item) => ({
                  ...(Number.isFinite(item.service_id)
                    ? { service_id: item.service_id }
                    : { service_id: 0 }),
                  qty: item.qty,
                  ...(Array.isArray(item.service_employee_ids) &&
                  item.service_employee_ids.length
                    ? { service_employee_ids: item.service_employee_ids }
                    : typeof item.service_employee_id === "number"
                      ? { service_employee_ids: [item.service_employee_id] }
                      : {}),
                })),
            }))
            .filter((entry) => entry.usage_items.length > 0),
        }
      : {}),
    ...(state.voucher_infor.combo.length
      ? {
          combo: state.voucher_infor.combo
            .filter((entry) => Number.isFinite(entry.customer_voucher_id))
            .map((entry) => ({
              customer_voucher_id: entry.customer_voucher_id,
              ...(entry.row_version ? { row_version: entry.row_version } : {}),
              usage_items: entry.usage_items
                .filter((item) => Number.isFinite(item.service_id) && item.qty > 0)
                .map((item) => ({
                  service_id: item.service_id,
                  qty: item.qty,
                  ...(Array.isArray(item.service_employee_ids) &&
                  item.service_employee_ids.length
                    ? { service_employee_ids: item.service_employee_ids }
                    : typeof item.service_employee_id === "number"
                      ? { service_employee_ids: [item.service_employee_id] }
                      : {}),
                })),
            }))
            .filter((entry) => entry.usage_items.length > 0),
        }
      : {}),
  }

  const order_infor = {
    subtotal: state.order.subtotal || 0,
    order_discount_total: state.order.order_discount_total || 0,
    coupon_code: state.order.coupon_code || undefined,
    coupon_discount_total: state.order.coupon_discount_total || 0,
    tax_total: state.order.tax_total || 0,
    fee_total: state.order.fee_total || 0,
    grand_total: state.order.grand_total || 0,
    paid_total:
      state.voucher_infor.money.length || (state.order.money_card_reduce || 0) > 0
        ? 0
        : state.order.paid_total || 0,
    note: state.order.note ?? null,
    row_version: state.order.row_version,
  }

  const requiresReceiverAccount =
    state.payments.method === PaymentMethod.BankTransfer ||
    state.payments.method === PaymentMethod.CreditCard

  const payment_infor = {
    method: state.payments.method, // PaymentMethod (1, 2, 3, etc.)
    ref_code: state.payments.ref_code || "string", // mặc định "string" nếu không có ref_code
    payment_status: state.payments.payment_status, // PaymentStatus (0, 1, etc.)
    debt_status: state.payments.debt_status, // DebtStatus (0, 1, etc.)
    ...(requiresReceiverAccount
      ? {
          ...(typeof state.payments.receiver_branch_id === "number"
            ? { receiver_branch_id: state.payments.receiver_branch_id }
            : {}),
          ...(typeof state.payments.receiver_branch_bank_account_id === "number"
            ? {
                receiver_branch_bank_account_id:
                  state.payments.receiver_branch_bank_account_id,
              }
            : {}),
          ...(state.payments.receiver_bank_name
            ? { receiver_bank_name: state.payments.receiver_bank_name }
            : {}),
          ...(state.payments.receiver_account_number
            ? { receiver_account_number: state.payments.receiver_account_number }
            : {}),
          ...(state.payments.receiver_account_name
            ? { receiver_account_name: state.payments.receiver_account_name }
            : {}),
          ...(state.payments.transfer_at
            ? { transfer_at: state.payments.transfer_at }
            : {}),
        }
      : {}),
  }

  const items = state.items.map((item) => {
    const voucherDetail = getVoucherDetailForItem(item, vouchers)
    const refId =
      item.type === OrderItemType.Voucher && item.price === 0
        ? item.sourceVoucherId ?? voucherDetail?.voucher_id ?? item.id
        : item.id
    const serviceEmployeeIds = Array.isArray(item.serviceEmployeeIds)
      ? item.serviceEmployeeIds.filter((id) => typeof id === "number")
      : []
    const normalizedServiceEmployeeIds =
      serviceEmployeeIds.length > 0
        ? serviceEmployeeIds
        : typeof item.serviceEmployeeId === "number"
          ? [item.serviceEmployeeId]
          : []

    return {
      code: item.code || "",
      ref_id: refId,
      service_type: item.type, // OrderItemType (0, 1, etc.)
      name_snapshot: item.name,
      unit_price: item.price,
      qty: item.quantity,
      ...(typeof item.discountAmount === "number" ? { discount_amount: item.discountAmount } : {}),
      ...(typeof item.discountPercent === "number" ? { discount_percent: item.discountPercent } : {}),
      service_employee_ids: normalizedServiceEmployeeIds.length
        ? normalizedServiceEmployeeIds
        : undefined,
      consultant_employee_id: item.consultantId || undefined,
      sales_employee_id: item.salesId || undefined,
      referrer_employee_id: item.referralId || undefined,
    }
  })

  return {
    voucher_infor: Object.keys(voucher_infor).length ? voucher_infor : undefined,
    order_infor,
    payment_infor,
    items,
  }
}
