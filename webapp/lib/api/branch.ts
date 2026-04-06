import { api } from "."
import type { Pagination } from "./common"

const PATH = "/branches"

export interface IBankAccount {
  id?: number
  bank_name: string
  bank_account_number: string
  bank_branch?: string
  is_active: boolean
}

export interface IBranchDetailBankAccount {
  id: number
  bank_name: string
  account_number?: string
  account_name?: string
  bank_branch?: string
  is_default?: boolean
  note?: string
}

export interface IBranchBankAccountPayload {
  bank_name: string
  account_number: string
  account_name: string
  bank_branch?: string
  is_default?: boolean
  note?: string
}

export interface IBranchDetailPickupAddress {
  id: number
  address_line: string
  ward?: string
  district?: string
  city?: string
  is_default?: boolean
  note?: string
}

export interface IBranchDetailEmployee {
  id: number
  code?: string | null
  full_name: string
  phone_number?: string | null
  email?: string | null
  avatar?: string | null
  is_active: boolean
  employee_status: number
  position_name?: string | null
}

export interface IBranchDetailDto {
  id: number
  branch_name: string
  address?: string
  city?: string
  phone_number?: string | null
  is_active: boolean
  bank_accounts?: IBranchDetailBankAccount[]
  pickup_addresses?: IBranchDetailPickupAddress[]
  employees?: IBranchDetailEmployee[]
}

export interface IBranchListItem {
  branchName?: string
  branch_name: string
  address: string
  city: string
  is_active: boolean
  isActive?: boolean
  created_by: string
  created_date: string
  updated_by: string
  updated_date: string
  id: number
  phone: string
  phone_number?: string
  phoneNumber?: string
  email?: string
  timezone: string
  district?: string
  ward?: string
  user_count?: number
  bank_accounts?: IBankAccount[]
}

export interface IBranchCreateUpdate {
  branch_name: string
  address?: string
  city?: string
  phone_number?: string
  is_active?: boolean
}

export interface IBranchListParams {
  page_index?: number
  page_size?: number
  text_search?: string
}

export const getList = async (params: IBranchListParams): Promise<Pagination<IBranchDetailDto>> => {
  try {
    const response = await api.get(PATH + "/search", { params })
    return response.data
  } catch (error) {
    console.error("Error fetching branch list:", error)
    throw error
  }
}

export const getMyBranches = async (): Promise<IBranchListItem[]> => {
  try {
    const response = await api.get("/auth/me/branches")
    const payload = response.data
    if (Array.isArray(payload)) return payload
    if (Array.isArray(payload?.items)) return payload.items
    return []
  } catch (error) {
    console.error("Error fetching assigned branches:", error)
    throw error
  }
}

export const createBranch = async (data: IBranchCreateUpdate) => {
  try {
    const response = await api.post(PATH, data)
    return response.data
  } catch (error) {
    console.error("Error creating branch:", error)
    throw error
  }
}

export const updateBranch = async (id: number, data: IBranchCreateUpdate) => {
  try {
    const response = await api.put(`${PATH}/${id}`, data)
    return response.data
  } catch (error) {
    console.error("Error updating branch:", error)
    throw error
  }
}

export const deleteBranch = async (id: number) => {
  try {
    const response = await api.delete(`${PATH}/${id}`)
    return response.data
  } catch (error) {
    console.error("Error deleting branch:", error)
    throw error
  }
}

export const toggleBranchStatus = async (id: number, is_active: boolean) => {
  try {
    const response = await api.patch(`${PATH}/${id}/status`, { is_active })
    return response.data
  } catch (error) {
    console.error("Error toggling branch status:", error)
    throw error
  }
}

export const getBranchDetail = async (id: number): Promise<IBranchDetailDto> => {
  try {
    const response = await api.get(`${PATH}/${id}/detail`)
    return response.data
  } catch (error) {
    console.error("Error fetching branch detail:", error)
    throw error
  }
}

export const createBranchBankAccount = async (
  branchId: number,
  data: IBranchBankAccountPayload,
) => {
  try {
    const response = await api.post(`${PATH}/${branchId}/bank-accounts`, data)
    return response.data
  } catch (error) {
    console.error("Error creating branch bank account:", error)
    throw error
  }
}

export const updateBranchBankAccount = async (
  branchId: number,
  bankAccountId: number,
  data: IBranchBankAccountPayload,
) => {
  try {
    const response = await api.put(
      `${PATH}/${branchId}/bank-accounts/${bankAccountId}`,
      data,
    )
    return response.data
  } catch (error) {
    console.error("Error updating branch bank account:", error)
    throw error
  }
}

export const deleteBranchBankAccount = async (
  branchId: number,
  bankAccountId: number,
) => {
  try {
    const response = await api.delete(
      `${PATH}/${branchId}/bank-accounts/${bankAccountId}`,
    )
    return response.data
  } catch (error) {
    console.error("Error deleting branch bank account:", error)
    throw error
  }
}
