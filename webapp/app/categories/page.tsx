"use client";

import { useSearchParams } from "next/navigation";
import { ServiceCategories } from "@/components/categories/service-categories";
import { ProductCategories } from "@/components/categories/product-categories";
import { CardCategories } from "@/components/categories/card-categories";
import { EmployeeCategories } from "@/components/categories/employee-categories";
import { SupplierCategories } from "@/components/categories/supplier-categories";

type CategoryType =
  | "services"
  | "products"
  | "cards"
  | "employees"
  | "suppliers";

const categoryTitles: Record<CategoryType, string> = {
  services: "Quản lý dịch vụ",
  products: "Quản lý sản phẩm",
  cards: "Quản lý thẻ",
  employees: "Quản lý nhân viên",
  suppliers: "Quản lý nhà cung cấp",
};

export default function CategoriesPage() {
  const searchParams = useSearchParams();
  const type = (searchParams.get("type") as CategoryType) || "services";

  const renderCategoryContent = () => {
    switch (type) {
      case "services":
        return <ServiceCategories />;
      case "products":
        return <ProductCategories />;
      case "cards":
        return <CardCategories />;
      case "employees":
        return <EmployeeCategories />;
      case "suppliers":
        return <SupplierCategories />;
      default:
        return <ServiceCategories />;
    }
  };

  return (
    <>
      <div className="bg-white/80 backdrop-blur-sm border-b border-white/20 px-4 lg:px-6 py-3 lg:py-4 flex-shrink-0">
        <h1 className="text-lg lg:text-xl font-semibold text-[#323130]">
          {categoryTitles[type]}
        </h1>
      </div>

      {/* Category Content */}
      <div className="flex-1 overflow-hidden">{renderCategoryContent()}</div>
    </>
  );
}
