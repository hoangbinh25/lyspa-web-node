import { api } from ".";
import { CardType, IServiceCombo, IVoucherCard } from "../types/voucher";
import { IResponse, Pagination } from "./common";

const PATH = "/vouchers";

export interface IVoucherType {
  value: number;
  name: string;
  number_of_voucher: number;
}

export const getVoucherTypes = async (): Promise<Pagination<IVoucherType>> => {
  try {
    const response = await api.get(PATH + "/GetListVoucherType");
    return response.data;
  } catch (error: any) {
    console.error("Error fetching voucher typesF:", error);
    return error;
  }
};

export interface IVoucher extends IVoucherCard {
  id: number;
}

export interface IVoucherItem {
  code: string;
  name: string;
  english_name: string;
  description: string;
  price: number;
  allow_edit_on_checkout: boolean;
  color_hex: string;
  type: number;
  usage_count?: number | null;
  amount: number;
  unlimited_usage: boolean;
  valid_from: number;
  months: number | null;
  days: number | null;
  service_duration_per_use: number;
  unit_service_value: number;
  auto_calc_unit_value_from_price_and_usage: boolean;
  reduce_commission_proportionally_when_discounted: boolean;
  is_display_in_cashier: boolean;
  created_by: string;
  created_date: string;
  updated_by: string;
  updated_date: string;
  id: number;
  services: IServiceCombo[] | null;
  combo_items?: IServiceCombo[] | null;
  number_of_customer_used: number;
}

export interface IQueryVoucher {
  type?: CardType;
  page_index?: number;
  page_size?: number;
  text_search?: string;
}

export const getListVoucher = async (
  query: Partial<IQueryVoucher>
): Promise<Pagination<IVoucherItem>> => {
  try {
    const response = await api.get(PATH + "/GetList", { params: query });

    return response.data;
  } catch (error: any) {
    console.error("Error fetching voucher list:", error);
    return error;
  }
};

export interface IQueryUnUsedVoucher extends IQueryVoucher {
  customer_id: number;
  branch_id?: number;
}

export const getUnUsedVouchers = async (
  query: Partial<IQueryUnUsedVoucher>
): Promise<Pagination<IVoucherItem>> => {
  try {
    const response = await api.get(PATH + "/GetListUnUseVouchers", {
      params: query,
    });
    return response.data;
  } catch (error: any) {
    console.error("Error fetching un used voucher list:", error);
    return error;
  }
};

export interface ICreateVoucherBody extends IVoucherCard { }

export const createVoucher = async (body: Partial<ICreateVoucherBody>) => {
  try {
    const response = await api.post(PATH + "/Create", body);
    return response.data;
  } catch (error) {
    console.error("Error adding voucher:", error);
    return error;
  }
};

export interface IUpdateVoucherBody extends IVoucherCard {
  id: number;
}

export const updateVoucher = async (body: Partial<IUpdateVoucherBody>) => {
  const { id, ...rest } = body;
  try {
    const response = await api.put(PATH + "/Update/" + id, rest);
    return response.data;
  } catch (error) {
    console.error("Error updating voucher:", error);
    return error;
  }
};

export const deleteVoucher = async (id: number) => {
  try {
    const response = await api.delete(PATH + "/Delete/" + id);
    return response.data;
  } catch (error) {
    console.error("Error deleting voucher:", error);
    return error;
  }
};

export interface IQueryUsedVoucher {
  customer_id?: number;
  branch_id?: number;
  issued_at?: string;
  expire_at?: string;
  status?: number;
  type?: CardType | undefined;
  page_index?: number;
  page_size?: number;
  text_search?: string;
  ownership_status?: number;
  voucher_id?: number;
}

export interface IUsedVoucher {
  customer_id: number;
  customer_name: string;
  voucher_id: number;
  voucher_name: string;
  branch_id: number | null;
  branch_name: string;
  code: string | null;
  description: string;
  card_function_description: string;
  type: CardType;
  type_name: string;
  issued_at: string;
  expire_at: string;
  usage_count?: number | null;
  used_uses?: number | null;
  number_uses?: number | null;
  initial_uses?: number | null;
  remaining_uses: number | null;
  remaining_balance: number | null;
  last_used_at: string | null;
  status: number;
  status_name: string;
  retrieve_reason: string | null;
  lock_reason: string | null;
  price: number | null;
  sale_price?: number | null;
  initial_balance?: number | null;
  initial_used_amount?: number | null;
  id: number;
  row_version?: string;
  rowVersion?: string;
  ownership_status?: number;
  phone_number?: string;
  services?: IServiceCombo[] | null;
  combo_items?: IServiceCombo[] | null;
}

export const getUsedVouchers = async (
  params: IQueryUsedVoucher
): Promise<Pagination<IUsedVoucher>> => {
  try {
    const response = await api.get(PATH + "/GetListVouchersUsed", { params });

    return response.data;
  } catch (error: any) {
    console.error("Error fetching used vouchers:", error);
    return error;
  }
};

export interface IProvideVoucherBody {
  customer_ids: number[];
  voucher_id: number;
  branch_id: number | null;
  ownership_status?: number;
  card_function_description?: string;
  description?: string;
  number_uses?: number | null;
  usage_count?: number | null;
  initial_uses?: number | null;
  remaining_uses?: number | null;
  price: number;
  sale_price?: number | null;
  initial_balance?: number | null;
  initial_used_amount?: number | null;
  remaining_balance?: number | null;
  issued_at: string;
  expire_at: string | null;
  services?: IServiceCombo[] | null;
}

export const provideToCustomer = async (body: IProvideVoucherBody) => {
  try {
    const response = await api.post(PATH + "/providetocustomer", body);
    return response.data;
  } catch (error) {
    console.error("Error providing voucher to customer:", error);
    throw error;
  }
};

export interface IUpdateCustomerVoucherBody
  extends Omit<IProvideVoucherBody, "customer_ids" | "voucher_id"> {
  row_version?: string;
}

export const updateCustomerVoucher = async (
  id: number,
  body: IUpdateCustomerVoucherBody
) => {
  try {
    const response = await api.put(`/customer-vouchers/${id}`, body);
    return response.data;
  } catch (error) {
    console.error("Error updating customer voucher:", error);
    throw error;
  }
};

export interface IUpdateStatusCustomerVoucherBody {
  id: number;
  status?: number;
  expire_at?: string;
  reason?: string;
}

export const updateStatusCustomerVoucher = async (
  body: IUpdateStatusCustomerVoucherBody
) => {
  try {
    const response = await api.post(
      PATH + "/UpdateStatusCustomerVoucher",
      body
    );
    return response.data;
  } catch (error) {
    console.error("Error updating status customer voucher:", error);
    return error;
  }
};

export interface ICustomerVoucherRechargeBody {
  additionalUses: number | null;
  additionalBalance: number | null;
}

export const rechargeCustomerVoucher = async (
  customerVoucherId: number,
  body: ICustomerVoucherRechargeBody
) => {
  try {
    const response = await api.post(
      `/ordervoucher/customer-voucher/${customerVoucherId}/recharge`,
      body
    );
    return response.data;
  } catch (error) {
    console.error("Error recharging customer voucher:", error);
    throw error;
  }
};

export interface ICustomerVoucherExtendBody {
  extendDays: number;
}

export const extendCustomerVoucher = async (
  customerVoucherId: number,
  body: ICustomerVoucherExtendBody
) => {
  try {
    const response = await api.post(
      `/ordervoucher/customer-voucher/${customerVoucherId}/extend`,
      body
    );
    return response.data;
  } catch (error) {
    console.error("Error extending customer voucher:", error);
    throw error;
  }
};

export interface IVoucherStatistics extends IResponse {
  number_of_customer: number;
  total_price_in_cash_card: number;
  total_price_in_usage_count_card: number;
  total_price_in_combo_card: number;
}

export interface IVoucherOverview extends IResponse {
  items: {
    active_card_customer_count: number;
    total_money_card_value: number;
    total_visit_card_value: number;
    total_combo_card_value: number;
  };
}

export const getVoucherStatistics = async (): Promise<
  IVoucherStatistics | Error
> => {
  try {
    const response = await api.get<IVoucherStatistics>(PATH + "/Statistics");
    return response.data;
  } catch (error: any) {
    console.error("Error fetching voucher statistics:", error);
    return error;
  }
};

export const getVoucherOverview = async (): Promise<
  IVoucherOverview | Error
> => {
  try {
    const response = await api.get<IVoucherOverview>(PATH + "/Overview");
    return response.data;
  } catch (error: any) {
    console.error("Error fetching voucher overview:", error);
    return error;
  }
};

export const getVoucherById = async (id: number): Promise<IVoucherItem> => {
  try {
    const response = await api.get<IVoucherItem>(
      PATH + "/GetById/" + id
    );
    return response.data;
  } catch (error: any) {
    console.error("Error fetching voucher by id:", error);
    return error;
  }
};

export const getCustomerVoucherById = async (id: number): Promise<IUsedVoucher> => {
  try {
    const response = await api.get<IUsedVoucher>(`/customer-vouchers/${id}`);
    return response.data;
  } catch (error: any) {
    console.error("Error fetching customer voucher by id:", error);
    return error;
  }
};

export interface IOverviewVoucherUsed extends IResponse {
  this_week: {
    number_of_voucher: number;
    start_time: string;
    end_time: string;
  };
  this_month: {
    number_of_voucher: number;
    start_time: string;
    end_time: string;
  };
  next_month: {
    number_of_voucher: number;
    start_time: string;
    end_time: string;
  };
}

export const getOverviewVoucherUsed = async (): Promise<
  IOverviewVoucherUsed | Error
> => {
  try {
    const response = await api.get<IOverviewVoucherUsed>(
      PATH + "/GetOverviewVouchersUsed"
    );
    return response.data;
  } catch (error: any) {
    console.error("Error fetching voucher statistics:", error);
    return error;
  }
};

export interface ICustomerVoucherParams {
  types?: number[];
  own?: boolean;
  page_index?: number;
  page_size?: number;
  text_search?: string;
  ownership_status?: number;
}

export const getListVouchersByCustomer = async (
  customerId: number,
  params: ICustomerVoucherParams = {}
): Promise<Pagination<IUsedVoucher>> => {
  try {
    const response = await api.get(
      PATH + `/GetListVouchersByCustomer/${customerId}`,
      { params }
    );
    return response.data;
  } catch (error: any) {
    console.error("Error fetching customer vouchers:", error);
    throw error;
  }
};
