import { api } from ".";

const PATH = "/ProductGroup";

export interface IProductGroupListItem {
  name: string;
  number_of_pruduct: number;
  products: [];
  id: number;
}

export const getList = async () => {
  try {
    const response = await api.get(PATH + "/GetList");
    return response.data;
  } catch (error) {
    console.error("Error fetching product group list:", error);
    return error;
  }
};

export interface ICreateProductGroupBody {
  name: string;
}

export const createProductGroup = async (body: ICreateProductGroupBody) => {
  try {
    const response = await api.post(PATH + "/Create", body);
    return response.data;
  } catch (error) {
    console.error("Error adding product group:", error);
    return error;
  }
};

export interface IUpdateProductGroupBody {
  id: number;
  name: string;
}

export const updateProductGroup = async (body: IUpdateProductGroupBody) => {
  try {
    const response = await api.put(PATH + "/Update", body);
    return response.data;
  } catch (error) {
    console.error("Error updating product group:", error);
    return error;
  }
};

export const deleteProductGroup = async (id: number) => {
  try {
    const response = await api.delete(PATH + "/Delete/" + id);
    return response.data;
  } catch (error) {
    console.error("Error deleting product group:", error);
    return error;
  }
};
