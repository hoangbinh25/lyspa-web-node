import { cn } from "@/lib/utils";
import * as React from "react";
import { Input } from "./input";
import { formatCurrencyVND } from "@/lib/utils/currency";

interface NumberInputProps
  extends Omit<React.ComponentProps<"input">, "type" | "onChange"> {
  value?: number | string;
  onChange?: (value: number) => void;
  allowNegative?: boolean;
  maxDecimal?: number;
  /** Nếu là true, khi blur sẽ hiển thị định dạng tiền (VD: 10,000 ₫) */
  isMoney?: boolean;
  /** Đơn vị hiển thị sau số tiền (VD: ₫, $, VNĐ) */
  currencySymbol?: string;
}

export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      className,
      value = 0,
      onChange,
      allowNegative = false,
      maxDecimal = 0,
      isMoney = false,
      currencySymbol = "₫",
      ...props
    },
    ref
  ) => {
    const effectiveMaxDecimal = isMoney ? 0 : Math.max(0, maxDecimal);
    const [internalValue, setInternalValue] = React.useState<string>(
      String(value ?? 0)
    );
    const [isFocused, setIsFocused] = React.useState(false);

    const normalizeNumericInput = React.useCallback(
      (raw: string) => {
        // Integer mode: keep only sign + digits to avoid treating thousand separators as decimal points.
        if (effectiveMaxDecimal <= 0) {
          let next = raw.replace(/[^\d-]/g, "");

          if (allowNegative) {
            const hasMinus = next.startsWith("-");
            next = next.replace(/-/g, "");
            if (hasMinus) next = `-${next}`;
          } else {
            next = next.replace(/-/g, "");
          }

          return next;
        }

        let next = raw.replace(/,/g, ".").replace(/[^\d.-]/g, "");

        if (allowNegative) {
          const hasMinus = next.startsWith("-");
          next = next.replace(/-/g, "");
          if (hasMinus) next = `-${next}`;
        } else {
          next = next.replace(/-/g, "");
        }

        const sign = next.startsWith("-") ? "-" : "";
        const unsigned = sign ? next.slice(1) : next;
        const [intPartRaw, ...restParts] = unsigned.split(".");
        const intPart = intPartRaw.replace(/\./g, "");
        const decimalRaw = restParts.join("");
        const hasDot = unsigned.includes(".");

        const decimalPart = decimalRaw.slice(0, effectiveMaxDecimal);
        if (!hasDot) return `${sign}${intPart}`;
        return `${sign}${intPart}.${decimalPart}`;
      },
      [allowNegative, effectiveMaxDecimal]
    );

    React.useEffect(() => {
      if (isFocused) return;

      if (isMoney) {
        const num = Number(value);
        if (!isNaN(num)) {
          setInternalValue(formatCurrencyVND(num));
          return;
        }
        setInternalValue("0");
        return;
      }

      if (value === null || value === undefined) {
        setInternalValue("");
        return;
      }
      setInternalValue(String(value));
    }, [isFocused, isMoney, value]);

    /** --- Xử lý khi người dùng nhập --- */
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let val = e.target.value;

      // Cho phép dấu trừ ở đầu nếu được cấu hình
      if (allowNegative && val === "-") {
        setInternalValue(val);
        return;
      }

      val = normalizeNumericInput(val);

      setInternalValue(val);

      const parsed = Number(val);
      if (Number.isFinite(parsed)) onChange?.(parsed);
      else onChange?.(0);
    };

    /** --- Khi focus: hiển thị số gốc, xóa 0 mặc định --- */
    const handleFocus = () => {
      setIsFocused(true);
      if (isMoney) {
        // bỏ định dạng khi focus để người dùng gõ số thô
        const numeric = normalizeNumericInput(internalValue);
        setInternalValue(numeric === "0" ? "" : numeric);
        return;
      }
      if (internalValue === "0") setInternalValue("");
    };

    /** --- Khi blur: hiển thị lại định dạng nếu là tiền --- */
    const handleBlur = () => {
      setIsFocused(false);

      let val = internalValue;
      if (val === "" || val === "-" || val === "." || val === "-.") val = "0";

      val = normalizeNumericInput(val);
      if (val.endsWith(".")) {
        val = val.slice(0, -1);
      }
      if (val === "" || val === "-") {
        val = "0";
      }

      if (isMoney) {
        const num = Number(val);
        if (!isNaN(num)) {
          setInternalValue(formatCurrencyVND(num));
          return;
        }
      }

      setInternalValue(val);
    };

    return (
      <Input
        ref={ref}
        type="text"
        inputMode={effectiveMaxDecimal > 0 ? "decimal" : "numeric"}
        value={internalValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={cn(
          "file:text-foreground no-spinner placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input flex h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
          className
        )}
        {...props}
      />
    );
  }
);

NumberInput.displayName = "NumberInput";
