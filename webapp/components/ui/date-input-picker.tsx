"use client";

import * as React from "react";
import { Calendar as CalendarIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { format as formatDateFn, isBefore, isAfter, isSameDay } from "date-fns";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type DateInputPickerProps = {
  id?: string;
  label?: string;
  placeholder?: string;
  className?: string;

  /** Giá trị từ bên ngoài (controlled). Nếu không truyền sẽ dùng state nội bộ */
  value?: Date | null;
  /** Callback khi đổi ngày */
  onChange?: (date: Date | null) => void;

  /** Giới hạn ngày nhỏ nhất/lớn nhất (optional) */
  minDate?: Date;
  maxDate?: Date;

  /** Khác */
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean; // mặc định: true
  displayFormat?: string; // ví dụ "dd/MM/yyyy", mặc định: "dd/MM/yyyy"
  popoverAlign?: "start" | "center" | "end";
  inputClassName?: string;
};

export function DateInputPicker({
  id,
  label,
  placeholder = "Select date",
  className,
  value,
  onChange,
  minDate,
  maxDate,
  disabled,
  required,
  clearable = true,
  displayFormat = "dd/MM/yyyy",
  popoverAlign = "start",
  inputClassName,
}: DateInputPickerProps) {
  const [open, setOpen] = React.useState(false);
  const isControlled = typeof value !== "undefined";
  const [innerDate, setInnerDate] = React.useState<Date | null>(value ?? null);

  // đồng bộ state nội bộ khi controlled value đổi
  React.useEffect(() => {
    if (isControlled) {
      setInnerDate(value ?? null);
    }
  }, [isControlled, value]);

  const setDate = React.useCallback(
    (next: Date | null) => {
      if (!isControlled) setInnerDate(next);
      onChange?.(next);
    },
    [isControlled, onChange]
  );

  const isOutOfBounds = React.useCallback(
    (d: Date) => {
      if (minDate && isBefore(d, stripTime(minDate))) return true;
      if (maxDate && isAfter(d, endOfDay(maxDate))) return true;
      return false;
    },
    [minDate, maxDate]
  );

  const disabledMatcher = React.useCallback(
    (d?: Date) => {
      if (!d) return false;
      return isOutOfBounds(d);
    },
    [isOutOfBounds]
  );

  const displayText =
    innerDate && !isOutOfBounds(innerDate)
      ? safeFormat(innerDate, displayFormat)
      : placeholder;

  const handleSelect = (d?: Date) => {
    if (!d) return;
    if (disabledMatcher(d)) return;
    setDate(d);
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDate(null);
    setOpen(false);
  };

  const handleClearPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!clearable || !innerDate || disabled) return;
    if (e.key !== "Backspace" && e.key !== "Delete") return;

    e.preventDefault();
    setDate(null);
    setOpen(false);
  };

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-2", className)}>
      {label ? (
        <Label htmlFor={id ?? "date-input"} className="px-1">
          {label} {required && <span className="text-destructive">*</span>}
        </Label>
      ) : null}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            id={id ?? "date-input"}
            variant="outline"
            disabled={disabled}
            className={cn(
              "relative h-9 w-full min-w-0 justify-start px-3 pr-14 text-left font-normal shadow-xs",
              !innerDate && "text-muted-foreground",
              inputClassName
            )}
            onKeyDown={handleTriggerKeyDown}
            aria-required={required}
            aria-haspopup="dialog"
            aria-expanded={open}
          >
            <span className="inline-flex min-w-0 flex-1 items-center gap-2 truncate">
              <CalendarIcon className="h-4 w-4 shrink-0 opacity-70" />
              <span className="truncate">{displayText}</span>
            </span>

            {clearable && innerDate && !disabled ? (
              <XIcon
                className="absolute right-9 top-1/2 h-4 w-4 -translate-y-1/2 opacity-70 hover:opacity-100"
                onPointerDown={handleClearPointerDown}
                onClick={handleClear}
                aria-label="Xóa ngày đã chọn"
              />
            ) : null}
            <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-70" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="w-auto overflow-hidden p-0"
          align={popoverAlign}
        >
          <Calendar
            mode="single"
            selected={innerDate ?? undefined}
            // Hiển thị dropdown month/year (yêu cầu shadcn Calendar hỗ trợ)
            captionLayout="dropdown"
            onSelect={handleSelect}
            // chặn chọn ngoài min/max
            disabled={disabledMatcher}
            // đảm bảo month hiển thị quanh ngày hiện tại hoặc min/max
            defaultMonth={computeDefaultMonth(innerDate, minDate, maxDate)}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

/* ---------------- helpers ---------------- */

function stripTime(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function endOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

function safeFormat(d: Date, fmt: string) {
  try {
    return formatDateFn(d, fmt);
  } catch {
    return d.toLocaleDateString();
  }
}

function computeDefaultMonth(
  current: Date | null,
  minDate?: Date,
  maxDate?: Date
) {
  if (current) return current;
  if (minDate) return minDate;
  if (maxDate) return maxDate;
  return new Date();
}
