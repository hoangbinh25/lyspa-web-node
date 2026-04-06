import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2 } from "lucide-react";
import { useGetBranchList } from "@/queries/branches";
import { useState } from "react";
import { Badge } from "../ui/badge";

export const EmployeeBranchFilter = ({
  onSelectBranch,
  value,
}: {
  onSelectBranch: (branchId: string) => void;
  value?: string;
}) => {
  const { data: branches } = useGetBranchList({});
  const branchesData = branches?.pages.flatMap((page) => page.items) || [];

  const [workBranchFilter, setWorkBranchFilter] = useState<string>("all");
  const selectedValue = value ?? workBranchFilter;

  const handleSelectBranch = (branchId: string) => {
    onSelectBranch(branchId);
    setWorkBranchFilter(branchId);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 mb-2">
        {/* <div className="h-6 w-6 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-sm">
                <Building2 className="h-3 w-3 text-white" />
              </div> */}
        <Label className="text-sm font-bold text-slate-800">
          Chi nhánh làm việc
        </Label>
        <Badge variant="outline" className="text-xs">
          {branches?.pages?.[0]?.total_count}
        </Badge>
      </div>
      <div className="relative">
        <Select value={selectedValue} onValueChange={handleSelectBranch}>
          <SelectTrigger className="h-10 border-2 w-full border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 bg-white rounded-lg font-medium text-sm">
            <div className="flex items-center gap-2">
              <Building2 className="h-3.5 w-3.5 text-blue-500" />
              <SelectValue placeholder="Chọn chi nhánh" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" onClick={() => handleSelectBranch("all")}>
              <div className="flex items-center justify-between w-full gap-8">
                <span className="text-sm">Tất cả chi nhánh</span>
              </div>
            </SelectItem>
            {branchesData.length > 0 &&
              branchesData.map((branch) => (
                <SelectItem value={branch.id.toString()} key={branch.id}>
                  <div className="flex items-center justify-between w-full gap-8">
                    <span className="text-sm">{branch.branch_name}</span>
                  </div>
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};
