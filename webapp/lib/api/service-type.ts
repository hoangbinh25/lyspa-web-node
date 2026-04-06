import { api } from ".";
import { IServiceListItem } from "./service";

const PATH = "/servicetype";

export interface IServiceTypeListItem {
  name: string;
  services: IServiceListItem[];
  id: number;
}

export const getServiceTypeList = async () => {
  try {
    const response = await api.get(PATH + "/getlist");
    return response.data;
  } catch (error) {
    console.error("Error fetching service type list:", error);
    return error;
  }
};

export interface ICreateServiceTypeBody {
  name: string;
}

export const createServiceType = async (body: ICreateServiceTypeBody) => {
  try {
    const response = await api.post(PATH + "/create", body);
    return response.data;
  } catch (error) {
    console.error("Error adding service type:", error);
    return error;
  }
};

export interface IUpdateServiceTypeBody {
  id: number;
  name: string;
}

export const updateServiceType = async (body: IUpdateServiceTypeBody) => {
  try {
    const response = await api.put(PATH + "/update", body);
    return response.data;
  } catch (error) {
    console.error("Error updating service type:", error);
    return error;
  }
};

export const deleteServiceType = async (id: number) => {
  try {
    const response = await api.delete(PATH + "/delete/" + id);
    return response.data;
  } catch (error) {
    console.error("Error deleting service type:", error);
    return error;
  }
};
