import { api } from ".";
import { CommissionTargetType } from "../types/enum";
import { IResponse } from "./common";

const PATH = "/CommissionGroup";

export enum UnitOfCommission {
  PERCENT = 1,
  VND = 2,
}

export interface ICommissionSettings {
  consulting_commission: number;
  consulting_commission_type: UnitOfCommission;
  sales_commission: number;
  sales_commission_type: UnitOfCommission;
  service_commission: number;
  service_commission_type: UnitOfCommission;
  referral_commission: number;
  referral_commission_type: UnitOfCommission;
}

export interface IGroupInfo {
  name: string;
  description: string;
  target_type: CommissionTargetType;
  service_id?: number;
  product_id?: number;
  employee_ids: number[];
  id: number;
}

export interface ICommissionGroupRequest {
  consulting_commission: number;
  consulting_commission_type: UnitOfCommission;
  sales_commission: number;
  sales_commission_type: UnitOfCommission;
  service_commission: number;
  service_commission_type: UnitOfCommission;
  referral_commission: number;
  referral_commission_type: UnitOfCommission;
  name: string;
  description: string;
  target_type: CommissionTargetType;
  service_id?: number;
  product_id?: number;
  employee_ids: number[];
}

export interface ICommissionGroupResponse {
  id: number;
  name: string;
  description: string;
  target_type: CommissionTargetType;
  service_id?: number;
  service_name?: string;
  product_id?: number;
  product_name?: string;
  is_active: boolean;
  created_date: string;
  updated_date: string;
  employees: IEmployeeCommission[];
}

export interface IEmployeeCommission {
  employee_id: number;
  employee_name: string;
  code: string;
  created_date: string;
  updated_date: string;

  commission_settings: ICommissionSettings;
  is_active: boolean;
}

export const createCommissionGroup = async (
  body: ICommissionGroupRequest
): Promise<ICommissionGroupResponse> => {
  try {
    const response = await api.post(PATH, body);
    return response.data;
  } catch (error: any) {
    console.error("Error adding commission group:", error);
    return error;
  }
};

export const updateGroupInfo = async (
  body: IGroupInfo
): Promise<ICommissionGroupResponse> => {
  try {
    const id = body.id;
    const response = await api.put(PATH + "/" + id, body);
    return response.data;
  } catch (error: any) {
    console.error("Error updating commission group:", error);
    return error;
  }
};

export const getById = async (
  id: number
): Promise<ICommissionGroupResponse> => {
  try {
    const response = await api.get(PATH + "/" + id);
    return response.data;
  } catch (error: any) {
    console.error("Error fetching commission group:", error);
    return error;
  }
};

export const deleteCommissionGroup = async (id: number): Promise<IResponse> => {
  try {
    const response = await api.delete(PATH + "/" + id);
    return response.data;
  } catch (error: any) {
    console.error("Error deleting commission group:", error);
    return error;
  }
};

export interface ITargetTypeParams {
  target_type: CommissionTargetType;
  target_id?: number;
}

export const getByTargetType = async (
  params: ITargetTypeParams
): Promise<ICommissionGroupResponse[]> => {
  try {
    const response = await api.get(PATH + "/by-target", { params });
    return response.data;
  } catch (error: any) {
    console.error("Error fetching commission group:", error);
    return error;
  }
};

export const getByEmployee = async (
  employeeId: number
): Promise<ICommissionGroupResponse[]> => {
  try {
    const response = await api.get(PATH + "/by-employee", {
      params: { employee_id: employeeId },
    });
    return response.data;
  } catch (error: any) {
    console.error("Error fetching commission group by employee:", error);
    return error;
  }
};

export interface IQuickUpdateItem extends ICommissionSettings {
  target_type: CommissionTargetType;
  service_id?: number;
  product_id?: number;
}

export interface IQuickUpdateBody {
  items: Array<IQuickUpdateItem>;
}

export const quickUpdateCommission = async (
  body: IQuickUpdateBody
): Promise<IResponse> => {
  try {
    const response = await api.post(PATH + "/quick-update", body);
    return response.data;
  } catch (error: any) {
    console.error("Error updating commission group:", error);
    return error;
  }
};

export interface IUpdateGroupCommission extends ICommissionSettings {
  groupId: number;
}

export interface IUpdateGroupCommissionResponse extends IResponse {
  commission_group_id: number;
  group_name: string;
  total_employees_updated: number;
  employee_names: string[];
  updated_settings: ICommissionSettings;
}

export const updateGroupCommission = async (
  body: IUpdateGroupCommission
): Promise<IResponse> => {
  const { groupId, ...rest } = body;
  try {
    const response = await api.put(PATH + "/group/" + groupId, rest);
    return response.data;
  } catch (error: any) {
    console.error("Error updating commission group:", error);
    return error;
  }
};

export interface IUpdateEmployeeCommission extends ICommissionSettings {
  employeeId: number;
  groupId: number;
}

export interface IUpdateEmployeeCommissionResponse extends IResponse {
  id: number;
  employee_id: number;
  employee_name: string;
  employee_avatar: string;
  employee_email: string;
  commission_group_id: number;
  commission_group_name: string;
  target_type: CommissionTargetType;
  target_type_name: string;
  service_id: number;
  service_name: string;
  product_id: number;
  product_name: string;
  consulting_commission: number;
  consulting_commission_type: UnitOfCommission;
  consulting_commission_display: string;
  sales_commission: number;
  sales_commission_type: UnitOfCommission;
  sales_commission_display: string;
  service_commission: number;
  service_commission_type: UnitOfCommission;
  service_commission_display: string;
  referral_commission: number;
  referral_commission_type: UnitOfCommission;
  referral_commission_display: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const updateEmployeeCommission = async (
  body: IUpdateEmployeeCommission
): Promise<IUpdateEmployeeCommissionResponse> => {
  const { employeeId, groupId, ...rest } = body;
  try {
    const response = await api.put(
      PATH + "/employee/" + employeeId + "/group/" + groupId,
      rest
    );
    return response.data;
  } catch (error: any) {
    console.error("Error updating commission group:", error);
    return error;
  }
};

export interface IEmployeeCommissionGroupDto {
  id: number;
  employee_id: number;
  employee_name: string;
  employee_avatar: string;
  employee_email: string;
  commission_group_id: number;
  commission_group_name: string;

  target_type: number;
  target_type_name: string;
  service_id?: number | null;
  service_name?: string | null;
  product_id?: number | null;
  product_name?: string | null;

  consulting_commission: number;
  consulting_commission_type: number;
  consulting_commission_display: string;

  sales_commission: number;
  sales_commission_type: number;
  sales_commission_display: string;

  service_commission: number;
  service_commission_type: number;
  service_commission_display: string;

  referral_commission: number;
  referral_commission_type: number;
  referral_commission_display: string;

  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const getEmployeeCommissionSettings = async (
  employeeId: number,
  targetType?: number
): Promise<IEmployeeCommissionGroupDto[]> => {
  try {
    const response = await api.get(`${PATH}/employee/${employeeId}/settings`, {
      params: targetType ? { targetType } : undefined,
    });
    // Backend returns { success: true, data: [...] }
    // Extract the data array from the wrapper
    if (response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    // Fallback if response is already an array (for backward compatibility)
    if (Array.isArray(response.data)) {
      return response.data;
    }
    console.warn("Unexpected response format from employee commission settings API:", response.data);
    return [];
  } catch (error: any) {
    console.error("Error fetching employee commission settings:", error);
    return [];
  }
};
