import { IServiceTypeListItem } from "@/lib/api/service-type";
import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { IServiceListItem } from "@/lib/api/service";
import { useGetServiceDetail } from "@/queries/service";
import { formatCurrencyVND } from "@/lib/utils/currency";

export const ServiceGroupItem = ({
  item,
  onSelect,
  isSelected,
  selectedGroupId,

  onSelectGroup,
}: {
  item: IServiceTypeListItem;
  onSelect: (service: IServiceListItem) => void;
  isSelected: boolean;
  selectedGroupId: number | null;
  onSelectGroup: (groupId: number | null) => void;
}) => {
  const [expanded, setExpanded] = useState(false);
  const [selectedService, setSelectedService] =
    useState<IServiceListItem | null>(null);

  const toggleServiceGroup = () => {
    setExpanded(!expanded);
    if (!expanded) {
      setSelectedService(null);
    }
    onSelectGroup(item.id);
  };

  const onSelectService = (service: IServiceListItem) => {
    onSelect(service);
    setSelectedService(service);
    onSelectGroup(item.id);
  };

  return (
    <div className="rounded-lg border border-slate-200 overflow-hidden bg-white">
      <button
        onClick={() => toggleServiceGroup()}
        className={`w-full flex items-center cursor-pointer justify-between px-4 py-3 transition-all ${isSelected
            ? "bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-500 hover:to-cyan-600 text-white"
            : "bg-gradient-to-r from-slate-50 to-slate-100 hover:from-slate-100 hover:to-slate-15 text-slate-800"
          }`}
      >
        <span className="text-xs font-bold uppercase tracking-wide">
          {item.name}
        </span>
        {expanded ? (
          <ChevronDown
            className={`w-4 h-4 ${isSelected ? "text-white" : "text-slate-600"
              }`}
          />
        ) : (
          <ChevronRight
            className={`w-4 h-4 ${isSelected ? "text-white" : "text-slate-600"
              }`}
          />
        )}
      </button>

      {expanded && (
        <div className="p-2 space-y-1 bg-slate-50/30">
          {item.services.map((service) => (
            <ServiceItem
              key={service.id}
              service={service}
              onSelectItem={onSelectService}
              isSelected={
                selectedService?.id === service.id &&
                selectedGroupId === item.id
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const ServiceItem = ({
  service,
  onSelectItem,
  isSelected,
}: {
  service: IServiceListItem;
  onSelectItem: (service: IServiceListItem) => void;
  isSelected: boolean;
}) => {
  if (!service) return null;

  return (
    <button
      key={service?.id}
      onClick={() => onSelectItem(service)}
      className={`w-full px-3 py-2.5 rounded-md transition-all cursor-pointer text-left group ${isSelected
          ? "bg-gradient-to-r from-cyan-500 to-cyan-600 shadow-sm"
          : "hover:bg-white hover:shadow-sm"
        }`}
    >
      <div className="flex items-center justify-between mb-1">
        <div
          className={`text-sm font-semibold ${isSelected
              ? "text-white"
              : "text-slate-900 group-hover:text-cyan-700"
            }`}
        >
          {service?.name}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span
          className={`text-xs font-medium ${isSelected ? "text-cyan-100" : "text-slate-500"
            }`}
        >
          Mã: {service?.code ?? "-"}
        </span>
        <span
          className={`text-xs font-semibold ${isSelected ? "text-white" : "text-slate-700"
            }`}
        >
          {formatCurrencyVND(service?.sell_price)}
        </span>
      </div>
    </button>
  );
};
