import { useQuery } from "@tanstack/react-query"
import { listProvinces, listWards } from "@/lib/api/vietnam"

export const useVietnamProvinces = (
  search = "",
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ["vietnam-provinces", search],
    queryFn: () => listProvinces(search),
    ...options,
  })
}

export const useVietnamWards = (
  provinceCode?: number,
  search = "",
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ["vietnam-wards", provinceCode, search],
    queryFn: () => listWards(provinceCode, search),
    enabled: typeof provinceCode === "number" && provinceCode > 0,
    ...options,
  })
}
