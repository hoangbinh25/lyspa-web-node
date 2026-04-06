import { api } from "."
import { isAxiosError } from "axios"
import type { Pagination } from "./common"

const PATH = "/employees"

const getApiErrorMessage = (data: any, fallback: string) => {
  return (
    data?.error_message ||
    data?.errorMessage ||
    data?.message ||
    fallback
  )
}

const ensureMutationSucceeded = <T>(data: T, fallbackMessage: string): T => {
  const isSuccess =
    typeof (data as any)?.is_success === "boolean"
      ? (data as any).is_success
      : typeof (data as any)?.isSuccess === "boolean"
        ? (data as any).isSuccess
        : true

  if (!isSuccess) {
    throw new Error(getApiErrorMessage(data, fallbackMessage))
  }

  return data
}

export interface IEmployeeSearchParams {
  is_active?: boolean
  position_id?: number
  branch_id?: number
  branch_ids?: number[]
  employee_status?: number
  page_index?: number
  page_size?: number
  text_search?: string
}

export interface IEmployeeBranch {
  id: number
  branch_name: string
  address?: string
  city?: string
  is_active?: boolean
  created_by?: string
  created_date?: string
  updated_by?: string
  updated_date?: string
}

export interface IEmployeeListItem {
  id: number
  code: string | null
  full_name: string
  phone_number: string
  email: string
  avatar: string | null
  address_line?: string
  ward?: string
  district?: string
  city?: string
  started_date: string | null
  is_active: boolean
  employee_status: number
  employee_status_text?: string
  position_id: number
  position_name: string
  role?: number
  branch_id?: number
  branch_name?: string
  branches?: IEmployeeBranch[]
  id_number?: string
  note?: string
}

export interface IEmployeeListResponse extends Pagination<IEmployeeListItem> {}

export const getList = async (params: IEmployeeSearchParams): Promise<IEmployeeListResponse> => {
  try {
    const response = await api.get(PATH + "/GetList", {
      params,
    })
    return response.data
  } catch (error: unknown) {
    if (isAxiosError(error)) {
      throw error
    }

    throw error instanceof Error
      ? error
      : new Error("Không thể tải danh sách nhân viên")
  }
}

export interface IGetEmployeeDetailResponse {
  id: number
  code: string
  full_name: string
  phone_number: string
  email: string
  avatar: string | null
  address_line?: string
  ward?: string
  district?: string
  city?: string
  started_date: string
  is_active: boolean
  employee_status: number
  employee_status_text: string
  position_id: number
  role: number
  position_name: string
  branches: IEmployeeBranch[]
  total_orders: number
  total_revenue: number
  total_service_qty: number
  total_product_qty: number
  total_voucher_qty: number
  customer_count: number
  customer_order_count: number
}

export const getDetail = async (id: number): Promise<IGetEmployeeDetailResponse | null> => {
  try {
    const response = await api.get(`${PATH}/GetById/${id}`)
    return response.data
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) {
      return null
    }
    console.error("Error fetching employee detail:", error)
    throw error
  }
}

export interface IEmployeeParticipationOrder {
  order_id?: number | null
  order_detail_id: number
  order_code: string
  transaction_date: string
  branch_id: number
  branch_name: string
  customer_id?: number | null
  customer_code?: string | null
  customer_name: string
  customer_phone?: string | null
  status: number
  order_total: number
  paid_total: number
  employee_revenue: number
  participated_item_count: number
}

export interface IEmployeeParticipationItem {
  order_item_id: number
  order_detail_id: number
  order_id?: number | null
  order_code: string
  transaction_date: string
  type_text: string
  item_name: string
  qty: number
  unit_price: number
  line_total: number
  branch_name: string
  customer_id?: number | null
  customer_code?: string | null
  customer_name: string
  participation_roles: string[]
}

export interface IEmployeeParticipationDetailResponse {
  orders: IEmployeeParticipationOrder[]
  items: IEmployeeParticipationItem[]
}

export const getParticipationDetail = async (id: number): Promise<IEmployeeParticipationDetailResponse | null> => {
  try {
    const response = await api.get(`${PATH}/GetParticipationDetail/${id}`)
    return response.data
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) {
      return null
    }
    console.error("Error fetching employee participation detail:", error)
    throw error
  }
}

export interface ICreateEmployeeBody {
  full_name: string
  phone_number: string
  email?: string
  avatar?: string
  address_line?: string
  ward?: string
  district?: string
  city?: string
  started_date?: string | null
  is_active: boolean
  employee_status: number
  position_id: number
  role: number
  branch_ids: number[]
  payroll_branch_id?: number | null
  password: string
}

export const create = async (body: ICreateEmployeeBody) => {
  try {
    const response = await api.post(PATH + "/Create", body)
    return ensureMutationSucceeded(response.data, "Thêm nhân viên thất bại")
  } catch (error: unknown) {
    console.error("Error adding employee:", error)

    if (isAxiosError(error)) {
      throw new Error(
        getApiErrorMessage(error.response?.data, "Thêm nhân viên thất bại"),
      )
    }

    if (error instanceof Error) {
      throw error
    }

    throw new Error("Thêm nhân viên thất bại")
  }
}

export interface IUpdateEmployeeBody extends ICreateEmployeeBody {
  id: number
}

export const update = async (body: IUpdateEmployeeBody) => {
  const { id, ...payload } = body
  try {
    const response = await api.put(`${PATH}/Update/${id}`, payload)
    return ensureMutationSucceeded(response.data, "Cập nhật nhân viên thất bại")
  } catch (error: unknown) {
    console.error("Error updating employee:", error)

    if (isAxiosError(error)) {
      throw new Error(
        getApiErrorMessage(error.response?.data, "Cập nhật nhân viên thất bại"),
      )
    }

    if (error instanceof Error) {
      throw error
    }

    throw new Error("Cập nhật nhân viên thất bại")
  }
}

export const deleteEmployee = async (id: number) => {
  try {
    const response = await api.delete(PATH + "/Delete" + "/" + id)
    ensureMutationSucceeded(response.data, "Xóa nhân viên thất bại")
    return true
  } catch (error: unknown) {
    console.error("Error deleting employee:", error)

    if (isAxiosError(error)) {
      throw new Error(
        getApiErrorMessage(error.response?.data, "Xóa nhân viên thất bại"),
      )
    }

    if (error instanceof Error) {
      throw error
    }

    throw new Error("Xóa nhân viên thất bại")
  }
}

export interface IUpdateEmployeeRoleBody {
  role: number // 0-4
}

export interface IUpdateEmployeeRoleResponse {
  is_success: boolean
  message?: string
  data?: {
    employee_id: number
    employee_name?: string
    old_role?: string
    new_role?: string
  }
  error_message?: string
}

export const updateEmployeeRole = async (employeeId: number, body: IUpdateEmployeeRoleBody) => {
  try {
    const response = await api.put(`/Employees/UpdateEmployeeRole/${employeeId}/role`, body)
    const data = response.data as IUpdateEmployeeRoleResponse

    if (!data?.is_success) {
      throw new Error(data?.error_message || "Cập nhật role thất bại")
    }

    return data
  } catch (error: unknown) {
    console.error("Error updating employee role:", error)

    if (isAxiosError(error)) {
      const message = (error.response?.data as any)?.errorMessage || error.message
      throw new Error(message || "Cập nhật role thất bại")
    }

    if (error instanceof Error) throw error

    throw new Error("Cập nhật role thất bại")
  }
}

export interface IEmployeeAvatarResponse {
  avatar_url: string
  key: string
}

export const updateEmployeeAvatar = async (
  employeeId: number,
  file: File,
): Promise<IEmployeeAvatarResponse> => {
  const formData = new FormData()
  formData.append("file", file)
  const response = await api.post(`/Employees/UpdateAvatar/${employeeId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return response.data
}
