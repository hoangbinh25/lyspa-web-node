import { api } from ".";
import { Customer } from "./customers";

export interface GroupListItem {
  name: string;
  description: string;
  customers: Customer[];
  customer_ids: number[];
  created_by: string;
  created_date: string;
  updated_by: string;
  updated_date: string;
  id: number;
}

export interface GroupSearchParams {
  page_index?: number;
  page_size?: number;
  text_search?: string;
}

export const searchGroups = async (params: GroupSearchParams) => {
  try {
    const paramsString = {
      pageIndex: params.page_index || 1,
      pageSize: params.page_size || 20,
      textSearch: params.text_search || "",
    };
    const query = new URLSearchParams(paramsString);
    const response = await api.get("/groups/search" + "?" + query.toString());

    return response.data;
  } catch (error) {
    console.error("Error fetching groups:", error);
    return [];
  }
};

export interface GroupCreateBody {
  name: string;
  description: string;
  customer_ids: number[];
}

export const createGroup = async (body: GroupCreateBody) => {
  try {
    const response = await api.post("/groups", body);
    return response.data;
  } catch (error) {
    return error;
  }
};

export const updateGroup = async (id: number, body: GroupCreateBody) => {
  try {
    const response = await api.put(`/groups/${id}`, body);

    return response.data;
  } catch (error) {
    return error;
  }
};

export const deleteGroup = async (id: number) => {
  try {
    const response = await api.delete(`/groups/${id}`);
    return response.data;
  } catch (error) {
    return error;
  }
};

export const getGroupById = async (id: number) => {
  try {
    const response = await api.get(`/groups/${id}`);
    return response.data;
  } catch (error) {
    return error;
  }
};
