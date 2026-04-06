"use client";

import * as React from "react";
import { NumericFormat } from "react-number-format";
import { Input } from "@/components/ui/input";

export function CurrencyInput({
  value,
  onChange,
  className,
}: {
  value: number;
  onChange: (value: number) => void;
  className?: string;
}) {
  const [internalValue, setInternalValue] = React.useState<number>(value ?? 0);
  const [touched, setTouched] = React.useState(false);

  // Đồng bộ internalValue với value từ props
  React.useEffect(() => {
    if (!touched) {
      setInternalValue(value);
    }
  }, [value, touched]);

  return (
    <div className="relative mb-3">
      <NumericFormat
        value={touched && internalValue === 0 ? "" : internalValue}
        onValueChange={(v) => {
          const newVal = v.floatValue ?? 0;
          setInternalValue(newVal);
          onChange(newVal);
        }}
        onFocus={() => {
          // Khi người dùng focus lần đầu, bỏ 0 đi
          if (internalValue === 0) {
            setInternalValue(0);
            setTouched(true);
          }
        }}
        onBlur={() => {
          // Nếu rỗng, khôi phục lại 0
          if (internalValue === 0) setTouched(false);
        }}
        thousandSeparator="."
        decimalSeparator=","
        decimalScale={0}
        allowNegative={false}
        allowLeadingZeros={false}
        inputMode="numeric"
        customInput={Input}
        className={`text-lg font-semibold pr-8 ${className}`}
        placeholder="Nhập số tiền"
      />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
        ₫
      </span>
    </div>
  );
}
