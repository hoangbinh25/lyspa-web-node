import { api } from ".";
import type { Pagination } from "./common";

const PATH = "/Coupon";

export interface IPromotionCondition {
  from_price: number;
  type: number;
  type_name: string;
  value: number;
}

export interface IPromotionListItem {
  id: number;
  name: string;
  is_active: boolean;
  start_at: string;
  end_at: string;
  sell_price: number;
  note: string;
  is_group_vouchers_to_order: boolean;
  apply_all_branches: boolean;
  branch_id: number | null;
  apply_all_customers: boolean;
  customer_id: number | null;
  apply_all_accounts: boolean;
  account_id: number | null;
  promotion_conditions: IPromotionCondition[];
  coupon_infos?: ICoupon[];
}

export interface IPromotionListQuery {
  page_index?: number;
  page_size?: number;
  text_search?: string;
  is_active?: boolean;
  branch_id?: number;
  customer_group_id?: number;
}

export interface IPromotionListResponse {
  items: IPromotionListItem[];
  page_index: number;
  total_pages: number;
  total_count: number;
  is_success: boolean;
  error_message: string | null;
}

export const getList = async (
  params: Partial<IPromotionListQuery>
): Promise<IPromotionListResponse> => {
  try {
    const response = await api.get<IPromotionListResponse>(
      PATH + "/GetPromotionProgram",
      { params }
    );
    return response.data;
  } catch (error: any) {
    console.error("Error fetching promotion list:", error);
    throw error;
  }
};

export const getDetail = async (id: number): Promise<IPromotionListItem> => {
  try {
    const response = await api.get<IPromotionListItem>(PATH + "/GetById/" + id);
    return response.data;
  } catch (error: any) {
    console.error("Error fetching promotion detail:", error);
    return error;
  }
};

export interface ICreatePromotionBody {
  name: string;
  is_active: boolean;
  start_at: string;
  end_at: string;
  sell_price: number;
  note: string;
  is_group_vouchers_to_order: boolean;
  apply_all_branches: boolean;
  branch_id: number | null;
  apply_all_customers: boolean;
  customer_id: number | null;
  apply_all_accounts: boolean;
  account_id: number | null;
  promotion_conditions: {
    from_price: number;
    type: number;
    type_name: string;
    value: number;
  }[];
}

export const createPromotion = async (body: ICreatePromotionBody) => {
  try {
    const response = await api.post(PATH + "/CreatePromotionProgram", body);
    return response.data;
  } catch (error) {
    console.error("Error creating promotion:", error);
    throw error;
  }
};

export interface IUpdatePromotionBody extends ICreatePromotionBody {
  id: number;
}

export const updatePromotion = async (body: IUpdatePromotionBody) => {
  try {
    const response = await api.put(PATH + "/UpdatePromotionProgram", body);
    return response.data;
  } catch (error) {
    console.error("Error updating promotion:", error);
    return error;
  }
};

export const deletePromotion = async (id: number) => {
  try {
    await api.delete(PATH + "/DeletePromotionProgram", {
      params: { id },
    });
    return true;
  } catch (error) {
    console.error("Error deleting promotion:", error);
    return false;
  }
};

// Voucher Batch APIs
export interface IVoucherBatch {
  id: number;
  code: string;
  name: string;
  discount_value: number;
  discount_type: "VND" | "%";
  status: "active" | "inactive";
  min_order_value: number;
  from_date: string;
  to_date: string;
  apply_by_month?: boolean;
  apply_by_day?: boolean;
  apply_by_weekday?: boolean;
  apply_by_hour?: boolean;
  apply_all_branches?: boolean;
  apply_specific_branch?: boolean;
  apply_all_customers?: boolean;
  apply_customer_group?: boolean;
  apply_all_accounts?: boolean;
  apply_specific_account?: boolean;
  allow_multiple_vouchers?: boolean;
  promotion_id: number;
}

export const getVoucherBatchList = async (promotionId: number) => {
  try {
    const response = await api.get(PATH + `/GetVoucherBatches/${promotionId}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching voucher batches:", error);
    return error;
  }
};

export interface ICreateVoucherBatchBody {
  code?: string;
  name: string;
  discount_value: number;
  discount_type: "VND" | "%";
  status: "active" | "inactive";
  min_order_value?: number;
  from_date: string;
  to_date: string;
  apply_by_month?: boolean;
  apply_by_day?: boolean;
  apply_by_weekday?: boolean;
  apply_by_hour?: boolean;
  apply_all_branches?: boolean;
  apply_specific_branch?: boolean;
  apply_all_customers?: boolean;
  apply_customer_group?: boolean;
  apply_all_accounts?: boolean;
  apply_specific_account?: boolean;
  allow_multiple_vouchers?: boolean;
  promotion_id: number;
}

export const createVoucherBatch = async (body: ICreateVoucherBatchBody) => {
  try {
    const response = await api.post(PATH + "/CreateVoucherBatch", body);
    return response.data;
  } catch (error) {
    console.error("Error creating voucher batch:", error);
    return error;
  }
};

export const updateVoucherBatch = async (
  body: ICreateVoucherBatchBody & { id: number }
) => {
  try {
    const response = await api.put(PATH + "/UpdateVoucherBatch", body);
    return response.data;
  } catch (error) {
    console.error("Error updating voucher batch:", error);
    return error;
  }
};

// Voucher APIs
export interface IVoucher {
  id: number;
  code: string;
  buyer?: string;
  issue_date: string;
  expiry_date: string;
  use_date?: string;
  price: number;
  status: "active" | "used" | "expired";
  batch_id: number;
}

export const getVoucherList = async (batchId: number) => {
  try {
    const response = await api.get(PATH + `/GetVouchers/${batchId}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching vouchers:", error);
    return error;
  }
};

export interface IGenerateVouchersBody {
  batch_id: number;
  quantity: number;
  code_length: number;
  prefix?: string;
  suffix?: string;
}

export interface ICreateCouponBody {
  promotion_program_id: number;
  quantity: number;
  prefix: string;
  suffix: string;
}

export const createCoupon = async (body: ICreateCouponBody) => {
  try {
    const response = await api.post(PATH + "/CreateCoupon", body);
    return response.data;
  } catch (error) {
    console.error("Error creating coupon:", error);
    throw error;
  }
};

export const generateVouchers = async (body: IGenerateVouchersBody) => {
  try {
    const response = await api.post(PATH + "/GenerateVouchers", body);
    return response.data;
  } catch (error) {
    console.error("Error generating vouchers:", error);
    return error;
  }
};

// Coupon APIs
export interface ICoupon {
  id: number;
  code: string;
  promotion_program_id: number;
  status: number; // 1 = active, 2 = expired
  sold_price: number | null;
  issued_at: string;
  expire_at: string;
  used_at: string | null;
  order_id: number | null;
  buyer_customer_id: number | null;
  created_by: string;
  created_date: string;
  updated_by: string;
  updated_date: string;
}

export interface IUsableCoupon extends ICoupon {
  promotion_conditions?: IPromotionCondition[];
  discount_type?: number;
  discount_value?: number;
  quantity?: number;
  promotion_name?: string;
  note?: string;
}

export interface IUsableCouponQuery {
  customer_id?: number;
  account_id?: number;
  branch_id?: number;
  page_index?: number;
  page_size?: number;
  text_search?: string;
}

export const getAllCoupons = async (): Promise<ICoupon[]> => {
  try {
    const response = await api.get<ICoupon[]>(PATH + "/GetAll");
    return response.data;
  } catch (error) {
    console.error("Error fetching all coupons:", error);
    throw error;
  }
};

export const getUsableCoupons = async (
  params: Partial<IUsableCouponQuery>
): Promise<Pagination<IUsableCoupon>> => {
  try {
    const response = await api.get<Pagination<IUsableCoupon>>(
      PATH + "/GetUsableCoupons",
      { params }
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching usable coupons:", error);
    throw error;
  }
};
