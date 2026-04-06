import { api } from "."
import type { Pagination } from "./common"

const PATH = "/product"

export interface IProductListQuery {
  is_active: boolean
  page_index: number
  page_size: number
  text_search: string
  product_group_id?: number
  branch_id?: number
}

export interface IProductListItem {
  product_name: string
  product_code: string
  category: string
  brand_name: string
  unit: string
  sell_price: number
  quantity: number
  is_out_of_stock?: boolean | null
  rate: number | null
  cost_price: number
  description: string
  image_url: string
  is_active: boolean
  product_group_id: number
  product_group_name: string | null
  created_by: string
  created_date: string
  updated_by: string
  updated_date: string
  id: number
}

export const getList = async (params: Partial<IProductListQuery>): Promise<Pagination<IProductListItem>> => {
  try {
    const response = await api.get(PATH + "/GetList", { params })
    return response.data
  } catch (error: any) {
    console.error("Error fetching product list:", error)
    return error
  }
}

export interface IGetProductDetailResponse {
  id: number
  product_name: string
  product_code: string
  category: string
  brand_name: string
  unit: string
  description: string | null
  image_url: string | null
  is_active: boolean
  product_group_id: number
  product_group_name: string
  sell_price: number
  cost_price: number
  quantity: number
  rate: number | null
  total_sold: number
  total_revenue: number
  order_count: number
  customer_count: number
  customer_order_count: number
}

export const getDetail = async (id: number): Promise<IGetProductDetailResponse> => {
  try {
    const response = await api.get(`${PATH}/GetById/${id}`)
    return response.data
  } catch (error) {
    console.error("Error fetching product detail:", error)
    throw error
  }
}

export interface ICreateProductBody {
  product_name: string
  product_code: string
  category: string
  brand_name: string
  unit: string
  price: number
  description: string
  image_url: string
  is_active: boolean
  product_group_id: number
}

export const createProduct = async (body: ICreateProductBody) => {
  try {
    const response = await api.post(PATH + "/Create", body)
    return response.data
  } catch (error) {
    console.error("Error adding product:", error)
    return error
  }
}

export interface IUpdateProductBody extends ICreateProductBody {
  id: number
}

export const updateProduct = async (body: IUpdateProductBody) => {
  try {
    const response = await api.put(PATH + "/Update", body)
    return response.data
  } catch (error) {
    console.error("Error updating product:", error)
    return error
  }
}

// export const deleteProduct = async (id: number) => {
//     try {
//         await api.delete(PATH + "/Delete" + "?id=" + id);
//         return true;
//     } catch (error) {
//         console.error("Error deleting product:", error);
//         return false;
//     }
// };
