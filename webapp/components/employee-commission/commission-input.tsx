import { UnitOfCommission } from "@/lib/api/employee-commission";
import { DollarSign, Percent } from "lucide-react";
import { Label } from "../ui/label";
import { NumberInput } from "../ui/number-input";

export const CommissionInput = ({
  label,
  icon: Icon,
  value,
  onChange,
  unit,
  onUnitChange,
}: {
  label: string;
  icon: any;
  value: number;
  onChange: (value: number) => void;
  unit: UnitOfCommission;
  onUnitChange: (unit: UnitOfCommission) => void;
}) => (
  <div className="space-y-1 rounded-lg border border-slate-200 bg-white p-2.5">
    <Label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
      <Icon className="h-3.5 w-3.5 text-slate-500" />
      {label}
    </Label>
    <div className="flex items-center gap-2">
      <NumberInput
        min={0}
        isMoney={unit === UnitOfCommission.VND}
        maxDecimal={unit === UnitOfCommission.PERCENT ? 2 : 0}
        value={value}
        onChange={onChange}
        className="h-9 flex-1 text-sm"
      />
      <div className="flex shrink-0 rounded-md border border-slate-200 overflow-hidden">
        <button
          type="button"
          onClick={() => onUnitChange(UnitOfCommission.PERCENT)}
          className={`px-2.5 py-1.5 text-sm font-medium transition-colors ${
            unit === UnitOfCommission.PERCENT
              ? "bg-blue-500 text-white"
              : "bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Percent className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onUnitChange(UnitOfCommission.VND)}
          className={`px-2.5 py-1.5 text-sm font-medium transition-colors border-l border-slate-200 ${
            unit === UnitOfCommission.VND
              ? "bg-green-500 text-white"
              : "bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <DollarSign className="h-4 w-4" />
        </button>
      </div>
    </div>
  </div>
);
