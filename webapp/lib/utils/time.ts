import { format } from "date-fns";
import { vi } from "date-fns/locale";

/**
 * Parse chuỗi thời lượng về số phút.
 * Hỗ trợ: "1h30m", "1h 30", "1h30", "1:30", "1.5h", "90", "75m",
 *          "1 giờ 30 phút", "2h", "45 phút", ...
 * @returns số phút (integer). Trả về NaN nếu không parse được.
 */
export function toMinutes(input: string | number): number {
  if (typeof input === "number" && Number.isFinite(input)) {
    return Math.round(input);
  }
  if (typeof input !== "string") return NaN;

  let s = input.trim().toLowerCase();
  if (!s) return NaN;

  s = s.replace(/,/g, ".");

  // 1) Dạng H:MM(:SS)?
  if (s.includes(":")) {
    const [h, m = "0", sec = "0"] = s.split(":").map((t) => t.trim());
    const hh = parseInt(h, 10);
    const mm = parseInt(m, 10);
    const ss = parseInt(sec, 10) || 0;
    if (Number.isFinite(hh) && Number.isFinite(mm)) {
      return hh * 60 + mm + Math.round(ss / 60);
    }
  }

  const H = "(?:h|hr|hrs|hour|hours|giờ|gio|tiếng|tieng)";
  const M = "(?:m|min|mins|minute|minutes|phút|phut)";

  // 2) Dạng chặt "1h30" (không có 'm') → ƯU TIÊN TRƯỚC
  const tightHM = s.match(new RegExp(`^(\\d+)\\s*${H}\\s*(\\d{1,2})$`));
  if (tightHM) {
    return parseInt(tightHM[1], 10) * 60 + parseInt(tightHM[2], 10);
  }

  // 3) Giờ + phút rời rạc
  const hoursMatch = s.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${H}`));
  const minutesMatch = s.match(new RegExp(`(\\d+)\\s*${M}`));

  let total = 0;
  if (hoursMatch) {
    total += Math.round(parseFloat(hoursMatch[1]) * 60);
  }
  if (minutesMatch) {
    total += parseInt(minutesMatch[1], 10);
  }
  if (hoursMatch || minutesMatch) {
    return total;
  }

  // 4) Chỉ có giờ thập phân
  const onlyH = s.match(new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${H}$`));
  if (onlyH) {
    return Math.round(parseFloat(onlyH[1]) * 60);
  }

  // 5) Chỉ có phút số
  if (/^\d+(\.\d+)?$/.test(s)) {
    return Math.round(parseFloat(s));
  }

  return NaN;
}

/**
 * Định dạng phút -> chuỗi.
 * style:
 *  - "h_m"   => "1h30m" (mặc định)
 *  - "colon" => "1:30"
 *  - "vi"    => "1 giờ 30 phút"
 */
export function fromMinutes(
  mins: number,
  style: "h_m" | "colon" | "vi" = "h_m"
): string {
  if (!Number.isFinite(mins)) return "";
  const sign = mins < 0 ? "-" : "";
  const abs = Math.abs(Math.round(mins));
  const h = Math.floor(abs / 60);
  const m = abs % 60;

  switch (style) {
    case "colon":
      return `${sign} ${h}:${String(m).padStart(2, "0")}`;
    case "vi":
      if (h && m) return `${sign} ${h} giờ ${m} phút`;
      if (h) return `${sign} ${h} giờ`;
      return `${sign} ${m} phút`;
    case "h_m":
    default:
      if (h && m) return `${sign} ${h}h ${m}m`;
      if (h) return `${sign} ${h}h`;
      return `${sign} ${m}m`;
  }
}

type TimeFormatType = "date" | "time" | "datetime";
export const getDateTime = (
  time: string = new Date().toISOString(),
  type: TimeFormatType = "datetime",
): string => {
  if (!time) {
    return "Không xác định";
  }
  const dateObj = new Date(time);

  switch (type) {
    case "date":
      return format(dateObj, "dd/MM/yyyy", { locale: vi });
    case "time":
      return format(dateObj, "HH:mm", { locale: vi });
    case "datetime":
      return format(dateObj, "HH:mm dd/MM/yyyy", { locale: vi });
    default:
      return format(dateObj, "HH:mm dd/MM/yyyy", { locale: vi });
  }
};
