import { api } from "."

const PATH = "/Stock"

export interface IStockGetList {
  id: number
  prev_remain: number
  current_remain: number
  total_count: number
  unit: string
  product_code: string
  product_name: string
  branch_name: string | null
  transfer_from_branch_name: string | null
  product_id: number
  transfer_from_branch_id: number | null
  branch_id: number | null
  qty_receive: number
  qty_sale: number
  qty_gift: number
  qty_use: number
  qty_transfer_to_branch: number
  note: string | null
  product: any | null
  branch: any | null
  employee_id?: number | null
  employee_name?: string | null
  created_by: string
  created_date: string
  updated_by: string
  updated_date: string | null
}

export interface IStockGetListResponse {
  items: IStockGetList[]
  page_index: number
  total_pages: number
  total_count: number
  is_success: boolean
  error_message: string | null
}

export interface IStockGetListParams {
  branch_id?: number
  from_date?: string
  to_date?: string
  month?: number
  year?: number
  page_index?: number
  page_size?: number
  text_search?: string
}

export interface IStockCreatePayload {
  product_id: number
  branch_id?: number | null
  qty_receive: number
  qty_sale: number
  qty_gift: number
  qty_use: number
  qty_transfer_to_branch?: number
  transfer_from_branch_id?: number | null
  transfer_to_branch_id?: number | null
  employee_id?: number | null
  note?: string
}

export interface IStockHistory {
  product_code: string
  product_name: string
  branch_name?: string | null
  transfer_from_branch_id?: number | null
  transfer_from_branch_name?: string | null
  transfer_to_branch_id?: number | null
  transfer_to_branch_name?: string | null
  stock_id: number
  product_id: number
  branch_id: number | null
  qty_receive: number
  qty_sale: number
  qty_gift: number
  qty_use: number
  qty_transfer_to_branch: number
  qty_after_change: number
  note: string | null
  employee_id?: number | null
  employee_name?: string | null
  created_by: string
  created_date: string
  updated_by: string
  updated_date: string
  id: number
}

export interface IStockHistoryResponse {
  items: IStockHistory[]
  page_index: number
  total_pages: number
  total_count: number
  is_success: boolean
  error_message: string | null
}

export interface IStockHistoryParams {
  from_date?: string
  to_date?: string
  branch_id?: number
  page_index?: number
  page_size?: number
  text_search?: string
}

export const getListStockData = async (params: IStockGetListParams): Promise<IStockGetListResponse> => {
  const res = await api.get(PATH + "/GetList", { params })
  return res.data
}

export const getStockById = async (id: number): Promise<IStockGetList> => {
  const res = await api.get(`${PATH}/GetById/${id}`)
  return res.data
}

export const createStock = async (payload: IStockCreatePayload | IStockCreatePayload[]): Promise<any> => {
  const res = await api.post(`${PATH}/Create`, Array.isArray(payload) ? payload : [payload])
  return res.data
}

export const getListHistories = async (params: IStockHistoryParams): Promise<IStockHistoryResponse> => {
  const res = await api.get(`${PATH}/GetListHistories`, { params })
  return res.data
}
