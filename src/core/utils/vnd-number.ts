/**
 * Số tiền VND kiểu Việt Nam: dấu chấm ngăn hàng nghìn, dấu phẩy thập phân (tối đa 2 số lẻ — khớp
 * `decimal(12,2)` của Backend). Dùng cho ô nhập giá (PriceInput) và mọi nơi hiển thị giá.
 */

/** Số chữ số thập phân tối đa Backend lưu được. */
export const VND_MAX_FRACTION_DIGITS = 2;

function groupThousands(digits: string): string {
  return digits.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * Chuẩn hóa chuỗi đang gõ thành dạng hiển thị: bỏ ký tự lạ và dấu chấm người dùng gõ, nhóm phần nguyên
 * theo nghìn, giữ một dấu phẩy và tối đa 2 số lẻ. Vẫn giữ trạng thái gõ dở như "15.500," hay "-".
 *
 * Ví dụ: "15500" → "15.500"; "15500,555" → "15.500,55"; "1.2.3" → "123".
 */
export function formatVndInput(raw: string, options: { allowNegative?: boolean } = {}): string {
  const isNegative = Boolean(options.allowNegative) && raw.trim().startsWith("-");
  const cleaned = raw.replace(/[^\d,]/g, "");
  const commaIndex = cleaned.indexOf(",");

  const integerDigits = commaIndex === -1 ? cleaned : cleaned.slice(0, commaIndex);
  const fractionDigits = commaIndex === -1 ? null : cleaned.slice(commaIndex + 1).replace(/,/g, "").slice(0, VND_MAX_FRACTION_DIGITS);

  let integerPart = groupThousands(integerDigits);
  if (integerPart === "" && fractionDigits !== null) integerPart = "0";

  const body = fractionDigits === null ? integerPart : `${integerPart},${fractionDigits}`;
  return isNegative ? `-${body}` : body;
}

/** Đọc lại số từ chuỗi hiển thị ("15.500,5" → 15500.5). Chuỗi rỗng / không có chữ số → undefined. */
export function parseVnd(text: string): number | undefined {
  const formatted = formatVndInput(text, { allowNegative: true });
  if (!/\d/.test(formatted)) return undefined;

  const value = Number(formatted.replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(value)) return undefined;
  // Làm tròn 2 số lẻ, tránh sai số nhị phân (0.1 + 0.2).
  return Math.round(value * 100) / 100;
}

/** Số → chuỗi cho ô nhập (không ký hiệu ₫): 15500.5 → "15.500,5". undefined/NaN → "". */
export function formatVndNumber(value: number | undefined | null): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return "";
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: VND_MAX_FRACTION_DIGITS }).format(value);
}

/**
 * Vị trí con trỏ sau khi định dạng lại: giữ con trỏ đứng sau cùng số "chữ số + dấu phẩy" như trước khi
 * định dạng, để chèn dấu chấm nghìn không làm con trỏ nhảy về cuối ô.
 */
export function caretAfterFormat(raw: string, caret: number, formatted: string): number {
  const significantBefore = raw.slice(0, caret).replace(/[^\d,-]/g, "").length;
  if (significantBefore === 0) return 0;

  let seen = 0;
  for (let index = 0; index < formatted.length; index++) {
    if (/[\d,-]/.test(formatted[index])) seen++;
    if (seen === significantBefore) return index + 1;
  }
  return formatted.length;
}
