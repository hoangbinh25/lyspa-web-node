import { api } from ".";
import { Pagination } from "./common";

const PATH = "/service";
const DETAIL_PATH = "/Service";

export interface IServiceListItem {
  code: string;
  name: string;
  image: string;
  sell_price: string;
  cost_price: string;
  unit_of_measure: number;
  process_time: string;
  is_active: boolean;
  description: string;
  service_type_id: number;
  service_type_name: string | null;
  created_by: string;
  created_date: string;
  rate: number | null;
  updated_by: string;
  updated_date: string;
  id: number;
}

export interface IServiceListQuery {
  service_type_id: number;
  page_index: number;
  page_size: number;
  text_search: string;
}

export interface IServiceDetail {
  id: number;
  serviceName: string;
  serviceCode: string;
  serviceTypeName: string;
  unitOfMeasure: number;
  processTime: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  serviceTypeId: number;
  sellPrice: number;
  costPrice: number;
  rate: number | null;
  totalSold: number;
  totalRevenue: number;
  orderCount: number;
  customerCount: number;
  customerOrderCount: number;
}

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
};

export const getList = async (
  params: Partial<IServiceListQuery>
): Promise<Pagination<IServiceListItem>> => {
  try {
    const response = await api.get(PATH + "/GetList", { params });
    return response.data;
  } catch (error: any) {
    console.error("Error fetching service list:", error);
    return error;
  }
};

export const getDetail = async (id?: number): Promise<IServiceListItem> => {
  try {
    const response = await api.get<IServiceListItem>(PATH + "/GetById/" + id);
    console.log("HEHE", response.data);
    return response.data;
  } catch (error: any) {
    console.error("Error fetching service detail:", error);
    return error;
  }
};

export const getServiceDetailById = async (
  id?: number
): Promise<IServiceDetail> => {
  if (!id) {
    throw new Error("Service id is required");
  }
  try {
    const response = await api.get(DETAIL_PATH + "/GetById/" + id);
    const data = response.data || {};
    return {
      id: toNumber(data.id),
      serviceName: data.service_name ?? data.serviceName ?? "",
      serviceCode: data.service_code ?? data.serviceCode ?? "",
      serviceTypeName: data.service_type_name ?? data.serviceTypeName ?? "",
      unitOfMeasure: toNumber(data.unit_of_measure ?? data.unitOfMeasure),
      processTime: data.process_time ?? data.processTime ?? "",
      description: data.description ?? null,
      imageUrl: data.image_url ?? data.imageUrl ?? null,
      isActive: Boolean(data.is_active ?? data.isActive),
      serviceTypeId: toNumber(data.service_type_id ?? data.serviceTypeId),
      sellPrice: toNumber(data.sell_price ?? data.sellPrice),
      costPrice: toNumber(data.cost_price ?? data.costPrice),
      rate: data.rate ?? null,
      totalSold: toNumber(data.total_sold ?? data.totalSold),
      totalRevenue: toNumber(data.total_revenue ?? data.totalRevenue),
      orderCount: toNumber(data.order_count ?? data.orderCount),
      customerCount: toNumber(data.customer_count ?? data.customerCount),
      customerOrderCount: toNumber(
        data.customer_order_count ?? data.customerOrderCount
      ),
    };
  } catch (error: any) {
    console.error("Error fetching service detail:", error);
    throw error;
  }
};

export interface ICreateServiceBody {
  code: string;
  name: string;
  image: string;
  sell_price: string;
  cost_price: string;
  unit_of_measure: number;
  process_time: string;
  is_active: boolean;
  description: string;
  service_type_id: number;
}

export const createService = async (body: ICreateServiceBody) => {
  try {
    const response = await api.post(PATH + "/Create", body);
    return response.data;
  } catch (error) {
    console.error("Error adding service:", error);
    return error;
  }
};

export interface IUpdateServiceBody extends ICreateServiceBody {
  id: number;
}

export const updateService = async (body: IUpdateServiceBody) => {
  try {
    const response = await api.put(PATH + "/Update", body);
    return response.data;
  } catch (error) {
    console.error("Error updating service:", error);
    return error;
  }
};

export const deleteService = async (id: number) => {
  try {
    await api.delete(PATH + "/Delete/" + id);
    return true;
  } catch (error) {
    console.error("Error deleting service:", error);
    return false;
  }
};
