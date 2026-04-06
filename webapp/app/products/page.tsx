import { ProductCategories } from "@/components/categories/product-categories";

export default function ProductsPage() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-hidden">
        <ProductCategories />
      </div>
    </div>
  );
}
