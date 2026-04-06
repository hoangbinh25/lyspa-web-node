// OrderFormContext.tsx
"use client"
import type React from "react"
import { createContext, useContext, useEffect, useMemo, useRef } from "react"
import { useOrderFormReducer, OrderActions, type IOrderData } from "./reducer"

// ---- Context types
type Ctx = ReturnType<typeof useOrderFormReducer> | null

const OrderFormContext = createContext<Ctx>(null)

const normalizeVoucherList = (value: unknown): IOrderData["voucher"] => {
  if (Array.isArray(value)) return value
  if (value && typeof value === "object") {
    return Object.values(value) as IOrderData["voucher"]
  }
  return []
}

export function OrderFormProvider({
  children,
  initial,
}: {
  children: React.ReactNode
  initial?: Partial<IOrderData>
}) {
  const store = useOrderFormReducer(initial)

  // Khi `initial` đổi -> HYDRATE (đồng bộ lại state từ ngoài)
  const prevJson = useRef<string>("")
  useEffect(() => {
    const nextJson = JSON.stringify(initial ?? {})
    if (nextJson !== prevJson.current && nextJson !== "{}") {
      prevJson.current = nextJson
      store._dispatch(
        OrderActions.hydrate({
          ...store.state, // giữ các field không có trong initial
          ...initial, // ghi đè từ initial
          order: { ...store.state.order, ...(initial?.order ?? {}) },
          customer: { ...store.state.customer, ...(initial?.customer ?? {}) },
          voucher: normalizeVoucherList(initial?.voucher ?? store.state.voucher),
          voucher_infor: initial?.voucher_infor ?? store.state.voucher_infor,
          payments: { ...store.state.payments, ...(initial?.payments ?? {}) },
          items: initial?.items ?? store.state.items,
        }),
      )
    }
  }, [initial, store])

  const value = useMemo(() => store, [store])

  return <OrderFormContext.Provider value={value}>{children}</OrderFormContext.Provider>
}

// Hook dùng trong component con
export function useOrderForm() {
  const ctx = useContext(OrderFormContext)
  if (!ctx) throw new Error("useOrderForm must be used within <OrderFormProvider>")
  return ctx
}
