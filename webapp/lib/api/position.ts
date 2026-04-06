import { api } from ".";
import { IEmployeeListItem } from "./employee";

const PATH = "/position";

export interface IPositionListItem {
  name: string;
  number_of_member: number;
  employees: IEmployeeListItem[];
  id: number;
}

export const getList = async () => {
  try {
    const response = await api.get(PATH + "/GetList");
    return response.data;
  } catch (error) {
    console.error("Error fetching position list:", error);
    throw error;
  }
};

export interface ICreatePositionBody {
  name: string;
}

export const createPosition = async (body: ICreatePositionBody) => {
  try {
    const response = await api.post(PATH + "/Create", body);
    return response.data;
  } catch (error) {
    console.error("Error adding position:", error);
    throw error;
  }
};
