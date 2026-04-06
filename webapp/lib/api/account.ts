import { isAxiosError } from "axios"
import { api } from "."

export interface IAccountBranch {
  id: number
  branch_name: string
}

export interface IMyProfile {
  id: number
  code: string
  full_name: string
  phone_number: string
  email: string | null
  avatar: string | null
  started_date: string | null
  is_active: boolean
  employee_status: number
  employee_status_text: string
  position_id: number
  position_name: string | null
  role: number
  role_name: string
  payroll_branch_id: number | null
  payroll_branch_name: string | null
  branches: IAccountBranch[]
}

interface IDataResponse<T> {
  is_success: boolean
  error_message?: string
  items: T
}

export interface IUpdateMyProfileBody {
  full_name: string
  phone_number: string
  email?: string | null
}

export interface IChangeMyPasswordBody {
  current_password: string
  new_password: string
  confirm_password: string
}

function getErrorMessage(error: unknown, fallbackMessage: string): Error {
  if (isAxiosError(error)) {
    const responseData = error.response?.data as
      | { error_message?: string; message?: string }
      | undefined
    const message = responseData?.error_message || responseData?.message || error.message
    return new Error(message || fallbackMessage)
  }

  return error instanceof Error ? error : new Error(fallbackMessage)
}

export const getMyProfile = async (): Promise<IMyProfile> => {
  try {
    const response = await api.get<IDataResponse<IMyProfile>>("/auth/me/profile")
    if (!response.data?.is_success || !response.data.items) {
      throw new Error(response.data?.error_message || "Không thể tải thông tin tài khoản")
    }
    return response.data.items
  } catch (error) {
    throw getErrorMessage(error, "Không thể tải thông tin tài khoản")
  }
}

export const updateMyProfile = async (body: IUpdateMyProfileBody): Promise<IMyProfile> => {
  try {
    const response = await api.put<IDataResponse<IMyProfile>>("/auth/me/profile", body)
    if (!response.data?.is_success || !response.data.items) {
      throw new Error(response.data?.error_message || "Không thể cập nhật thông tin tài khoản")
    }
    return response.data.items
  } catch (error) {
    throw getErrorMessage(error, "Không thể cập nhật thông tin tài khoản")
  }
}

export const updateMyAvatar = async (file: File): Promise<IMyProfile> => {
  const formData = new FormData()
  formData.append("file", file)

  try {
    const response = await api.post<IDataResponse<IMyProfile>>("/auth/me/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })

    if (!response.data?.is_success || !response.data.items) {
      throw new Error(response.data?.error_message || "Không thể cập nhật ảnh đại diện")
    }

    return response.data.items
  } catch (error) {
    throw getErrorMessage(error, "Không thể cập nhật ảnh đại diện")
  }
}

export const changeMyPassword = async (body: IChangeMyPasswordBody): Promise<string> => {
  try {
    const response = await api.post<{ message?: string }>("/auth/change-password", body)
    return response.data?.message || "Đổi mật khẩu thành công"
  } catch (error) {
    throw getErrorMessage(error, "Không thể đổi mật khẩu")
  }
}
