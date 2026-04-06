import { SupplierCategories } from "@/components/categories/supplier-categories";

export default function SuppliersPage() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="bg-white border-b border-slate-200 px-6 py-4">
        <h1 className="text-xl font-semibold text-slate-900">
          Quản lý nhà cung cấp
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Quản lý thông tin nhà cung cấp và đối tác
        </p>
      </div>
      <div className="flex-1 overflow-hidden">
        <SupplierCategories />
      </div>
    </div>
  );
}
