import { IProductListQuery } from "@/lib/api/product";
import { IServiceListQuery } from "@/lib/api/service";
import { useGetServiceList } from "./service";
import { useGetListProduct } from "./product";

export enum SearchCategory {
  SERVICE,
  PRODUCT,
}

export type SearchParams = IProductListQuery | IServiceListQuery;

export const useSearchByCategory = (
  category: SearchCategory,
  searchParams: SearchParams
) => {
  if (category === SearchCategory.SERVICE) {
    return useGetServiceList(searchParams);
  }
  if (category === SearchCategory.PRODUCT) {
    return useGetListProduct(searchParams);
  }
};
