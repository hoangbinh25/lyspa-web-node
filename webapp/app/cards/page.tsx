import { CardCategories } from "@/components/categories/card-categories";

export default function CardsPage() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      
      <div className="flex-1 overflow-hidden">
        <CardCategories />
      </div>
    </div>
  );
}
