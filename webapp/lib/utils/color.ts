/**
 * Validate xem một chuỗi có phải là màu CSS hợp lệ không.
 * Nếu không hợp lệ thì trả về màu mặc định xanh mạ.
 */
export function validateColor(value: string, fallback = "#00FF00"): string {
  if (!value) return fallback;

  // Tạo 1 element tạm để browser tự parse
  const s = new Option().style;
  s.color = value;
  // Nếu browser giữ lại giá trị → màu hợp lệ
  if (s.color !== "") {
    return value;
  }

  return fallback;
}
