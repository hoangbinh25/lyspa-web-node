"use client";

import { useGetServiceTypeList } from "@/queries/service-type";
import { ServiceGroupItem } from "./service-group-item";
import { useState } from "react";
import type { IServiceTypeListItem } from "@/lib/api/service-type";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sparkles, Package } from "lucide-react";
import { CommissionTargetType } from "@/lib/types/enum";
import { useGetListProductGroup } from "@/queries/product-group";
import { ProductGroupItem } from "./product-group-item";
import type { IProductGroupListItem } from "@/lib/api/product-group";

import type { IServiceListItem } from "@/lib/api/service";
import type { IProductListItem } from "@/lib/api/product";

export const ServiceGroupsSidebar = ({
  onSelectService,
  onSelectProduct,
  onSelectTarget,
  target,
}: {
  onSelectService: (service: IServiceListItem) => void;
  onSelectProduct: (product: IProductListItem) => void;
  onSelectTarget: (target: CommissionTargetType) => void;
  target: CommissionTargetType;
}) => {
  const { data: serviceGroup } = useGetServiceTypeList();
  const { data: productGroups } = useGetListProductGroup();

  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="p-4 pb-3 border-b border-slate-200">
        <Tabs
          value={
            target === CommissionTargetType.Service ? "services" : "products"
          }
          onValueChange={(val) =>
            onSelectTarget(
              val === "services"
                ? CommissionTargetType.Service
                : CommissionTargetType.Product
            )
          }
        >
          <TabsList className="grid w-full grid-cols-2 h-9">
            <TabsTrigger
              value="services"
              className="flex items-center gap-1.5 text-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Dịch vụ</span>
            </TabsTrigger>
            <TabsTrigger
              value="products"
              className="flex items-center gap-1.5 text-sm"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Sản phẩm</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-3">
          {target === CommissionTargetType.Service ? (
            serviceGroup?.items?.length > 0 ? (
              serviceGroup.items.map((group: IServiceTypeListItem) => (
                <ServiceGroupItem
                  key={group.id}
                  item={group}
                  isSelected={selectedGroup === group.id}
                  onSelect={onSelectService}
                  selectedGroupId={selectedGroup}
                  onSelectGroup={() => setSelectedGroup(group.id)}
                />
              ))
            ) : (
              <p className="text-sm text-slate-500 text-center py-8">
                Không có nhóm dịch vụ
              </p>
            )
          ) : productGroups?.items?.length > 0 ? (
            productGroups.items.map((group: IProductGroupListItem) => (
              <ProductGroupItem
                key={group.id}
                item={group}
                isSelected={selectedGroup === group.id}
                onSelect={onSelectProduct}
                selectedGroupId={selectedGroup}
                onSelectGroup={() => setSelectedGroup(group.id)}
              />
            ))
          ) : (
            <div className="text-sm text-slate-500 text-center py-8">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p>Không có nhóm sản phẩm</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
