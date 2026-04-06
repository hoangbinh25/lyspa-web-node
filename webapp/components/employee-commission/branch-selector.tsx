"use client";

import { useState, useMemo } from "react";
import { Building2, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useGetBranchList } from "@/queries/branches";
import { Badge } from "@/components/ui/badge";

interface BranchSelectorProps {
  value: string;
  onValueChange: (value: string) => void;
}

export function BranchSelector({ value, onValueChange }: BranchSelectorProps) {
  const [open, setOpen] = useState(false);
  const { data: branches } = useGetBranchList({});

  const branchesData = useMemo(
    () => branches?.pages.flatMap((page) => page.items) || [],
    [branches]
  );

  const selectedBranch = branchesData.find(
    (branch) => branch.id.toString() === value
  ) || branchesData[0];

  const totalCount = branches?.pages?.[0]?.total_count || 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700">
          Chi nhánh
        </label>
        <Badge
          variant="outline"
          className="text-xs bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200 text-blue-700"
        >
          {totalCount}
        </Badge>
      </div>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full h-10 justify-between border-slate-200 hover:border-cyan-400 hover:bg-cyan-50/50 hover:text-cyan-700 transition-all bg-transparent"
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-sm flex-shrink-0">
                <Building2 className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-sm font-medium truncate">
                {selectedBranch?.branch_name}
              </span>
            </div>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[320px] p-0" align="start">
          {/* Header with gradient */}
          <div className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white p-3 rounded-t-md">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Chọn chi nhánh
            </h3>
            <p className="text-xs opacity-90 mt-0.5">
              {totalCount} chi nhánh khả dụng
            </p>
          </div>

          <Command>
            {/* <CommandInput
              placeholder="Tìm kiếm chi nhánh..."
              className="h-10"
            /> */}
            <CommandList className="max-h-[280px]">
              <CommandEmpty>
                <div className="py-6 text-center">
                  <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">
                    Không tìm thấy chi nhánh
                  </p>
                </div>
              </CommandEmpty>
              <CommandGroup>
                {/* All branches option */}
                {/* <CommandItem
                  value="all"
                  onSelect={() => {
                    onValueChange("all");
                    setOpen(false);
                  }}
                  className="cursor-pointer"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-400 to-slate-500 flex items-center justify-center shadow-sm">
                      <Building2 className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm">
                        Tất cả chi nhánh
                      </div>
                      <div className="text-xs text-slate-500">
                        Xem tất cả {totalCount} chi nhánh
                      </div>
                    </div>
                    {value === "all" && (
                      <Check className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                    )}
                  </div>
                </CommandItem> */}

                {/* Individual branches */}
                {branchesData.map((branch) => (
                  <CommandItem
                    key={branch.id}
                    value={branch.branch_name}
                    onSelect={() => {
                      onValueChange(branch.id.toString());
                      setOpen(false);
                    }}
                    className="cursor-pointer"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-sm">
                        <Building2 className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">
                          {branch.branch_name}
                        </div>
                        {branch.address && (
                          <div className="text-xs text-slate-500 truncate">
                            📍 {branch.address}
                          </div>
                        )}
                      </div>
                      {value === branch.id.toString() && (
                        <Check className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
