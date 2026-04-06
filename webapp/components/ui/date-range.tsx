"use client";

import * as React from "react";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function DateRangePicker({
  initials,
  value,
  onChange,
  className,
  buttonClassName,
}: {
  initials?: DateRange;
  value?: DateRange;
  onChange?: (next?: DateRange) => void;
  className?: string;
  buttonClassName?: string;
}) {
  const [internalDate, setInternalDate] = React.useState<DateRange | undefined>(
    initials
  );
  const date = value ?? internalDate;
  const [draftDate, setDraftDate] = React.useState<DateRange | undefined>(date);
  const [open, setOpen] = React.useState(false);

  const handleSelect = (next?: DateRange) => {
    setDraftDate(next);
  };

  const handleClear = () => {
    setDraftDate(undefined);
  };

  const handleConfirm = () => {
    if (!value) {
      setInternalDate(draftDate);
    }
    onChange?.(draftDate);
    setOpen(false);
  };

  return (
    <div className={cn("hidden md:flex items-center", className)}>
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (nextOpen) {
            setDraftDate(date);
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            className={cn(
              "h-10 px-3 rounded-md border border-slate-200 bg-white shadow-sm hover:bg-slate-50 hover:border-slate-300 transition-colors",
              "flex items-center gap-2 text-sm font-medium text-slate-700",
              !date && "text-muted-foreground",
              buttonClassName
            )}
          >
            <span className="flex items-center justify-center h-7 w-7 rounded-full bg-slate-100 text-slate-500">
              <CalendarIcon className="h-4 w-4" />
            </span>
            {date?.from ? (
              date.to ? (
                <span className="flex items-center gap-2">
                  <span className="text-slate-900">
                    {format(date.from, "dd-MM-yyyy")}
                  </span>
                  <span className="text-slate-400">→</span>
                  <span className="text-slate-900">
                    {format(date.to, "dd-MM-yyyy")}
                  </span>
                </span>
              ) : (
                <span className="text-slate-900">
                  {format(date.from, "dd-MM-yyyy")}
                </span>
              )
            ) : (
              <span className="text-slate-400">Chọn khoảng thời gian</span>
            )}
            <span className="ml-1 text-slate-400">▾</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2 space-y-2" align="start">
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={draftDate?.from}
            selected={draftDate}
            onSelect={handleSelect}
            numberOfMonths={2}
            showOutsideDays={false}
            classNames={{
              today:
                "bg-amber-100 text-amber-800 rounded-md data-[selected=true]:rounded-none",
            }}
          />
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              className="text-red-500 hover:text-red-600 hover:bg-red-100"
              onClick={handleClear}
            >
              <X className="h-4 w-4 mr-1" /> Đặt lại
            </Button>
            <Button size="sm" variant='default' className="bg-blue-500" onClick={handleConfirm}>
              Xác nhận
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
