import { api } from ".";

export interface VietnamWard {
  name: string;
  code: number;
  division_type: string;
  codename: string;
  province_code: number;
}

export interface VietnamProvince {
  name: string;
  code: number;
  division_type: string;
  codename: string;
  phone_code: number;
  wards?: VietnamWard[];
}

export const listProvinces = async (
  search = "",
  includeWards = false
): Promise<VietnamProvince[]> => {
  const res = await api.get("/Locations/provinces", {
    params: {
      search: search || undefined,
      include_wards: includeWards || undefined,
    },
  });
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data?.items)) return res.data.items;
  return [];
};

export const listWards = async (
  provinceCode?: number,
  search = ""
): Promise<VietnamWard[]> => {
  const res = await api.get("/Locations/wards", {
    params: {
      p: provinceCode || undefined,
      search: search || undefined,
    },
  });
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data?.items)) return res.data.items;
  return [];
};
