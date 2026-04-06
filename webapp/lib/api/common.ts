import { api } from ".";

export const apiClient = api;

export interface Pagination<T> {
  items: T[];
  page_index: number;
  page_size: number;
  total_count: number;
  total_pages: number;
  is_success: boolean;
  status_code: number;
}

export interface IResponse {
  is_success: boolean;
  status_code: number;
}

export enum ImageEntity {
  Customer = "customer",
  Employee = "employee",
  Service = "service",
  Product = "product",
}

export interface IUploadImageByEntity {
  entity_type: ImageEntity;
  entity_id: string;
  files: File[];
}

export interface IUploadImageByEntityResponse {
  entity_type: ImageEntity;
  entity_id: string;
  uploaded: [
    {
      entity_type: ImageEntity;
      entity_id: string;
      url: string;
      is_primary: boolean;
      created_by: string;
      created_date: string;
      updated_by: string;
      updated_date: string;
      id: number;
    }
  ];
}

export const uploadImageByEntity = async (
  data: IUploadImageByEntity
): Promise<IUploadImageByEntityResponse> => {
  const params = {
    entity_type: data.entity_type,
    entity_id: data.entity_id,
  };
  const formData = new FormData();
  data.files.forEach((file) => formData.append("files", file));

  const res = await api.post("/R2Images/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    params,
  });

  return res.data;
};
