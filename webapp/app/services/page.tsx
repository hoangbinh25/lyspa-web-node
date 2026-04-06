import { ServiceCategories } from "@/components/categories/service-categories";

export default function ServicesPage() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-hidden">
        <ServiceCategories />
      </div>
    </div>
  );
}
