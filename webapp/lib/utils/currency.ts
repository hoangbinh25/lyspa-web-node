export function formatCurrencyVND(
  value?: number | string | null,
  options?: { showNegative?: boolean }
): string {
  if (value == null || value === "") return "0 ₫";

  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "0 ₫";

  const absValue = Math.abs(num);
  const formatted = absValue.toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
  });

  return options?.showNegative ? `- ${formatted}` : formatted;
}
