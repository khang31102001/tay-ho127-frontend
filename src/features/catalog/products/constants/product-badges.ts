/**
 * Badge (nhãn nổi bật) của sản phẩm: Admin chọn một nhãn có sẵn hoặc gõ nhãn tùy chỉnh, rồi chọn màu.
 * Backend lưu chữ ở `Product.Badge` (tối đa 64 ký tự) và khóa màu ở `Product.BadgeColor` (vd. "red").
 * Thêm/đổi nhãn gợi ý hay màu chỉ cần sửa file này.
 *
 * Module thuần (không "use client") để cả Server Component của Site (ProductDetail) lẫn form Admin
 * import được. Dùng màu Tailwind cố định thay vì `brand-*` vì Admin trỏ lại `--brand-*` sang bảng màu
 * Admin — badge phải cùng màu ở cả hai nơi. Class viết đầy đủ để Tailwind quét được.
 */

/** Độ dài tối đa của chữ trên nhãn (khớp cột products.badge). */
export const PRODUCT_BADGE_MAX_LENGTH = 64;

export type ProductBadgeColor = {
  /** Khóa lưu ở Backend (`badge_color`). */
  key: string;
  /** Tên màu hiển thị trong ô chọn màu của Admin. */
  name: string;
  /** Class nền + chữ của nhãn. */
  className: string;
};

/** Bảng màu nhãn — thứ tự này là thứ tự ô chọn màu trong Admin. */
export const PRODUCT_BADGE_COLORS: readonly ProductBadgeColor[] = [
  { key: "red", name: "Đỏ", className: "bg-red-600 text-white" },
  { key: "orange", name: "Cam", className: "bg-orange-500 text-white" },
  { key: "amber", name: "Nâu vàng", className: "bg-amber-700 text-white" },
  { key: "emerald", name: "Xanh lá", className: "bg-emerald-600 text-white" },
  { key: "lime", name: "Xanh cốm", className: "bg-lime-700 text-white" },
  { key: "teal", name: "Xanh ngọc", className: "bg-teal-600 text-white" },
  { key: "sky", name: "Xanh trời", className: "bg-sky-600 text-white" },
  { key: "violet", name: "Tím", className: "bg-violet-600 text-white" },
  { key: "pink", name: "Hồng", className: "bg-pink-600 text-white" },
  { key: "slate", name: "Xám đậm", className: "bg-slate-700 text-white" },
];

/** Màu của nhãn tùy chỉnh khi Admin chưa chọn màu. */
export const DEFAULT_PRODUCT_BADGE_COLOR = "red";

export type ProductBadgeOption = {
  /** Chữ gợi ý (Admin vẫn sửa được). */
  label: string;
  /** Khóa màu mặc định của nhãn này. */
  color: string;
};

/** Nhãn marketing gợi ý — thứ tự này là thứ tự trong ô chọn của Admin. */
export const PRODUCT_BADGES: readonly ProductBadgeOption[] = [
  { label: "Bán chạy", color: "red" },
  { label: "Mới", color: "emerald" },
  { label: "Đặc biệt", color: "orange" },
  { label: "Khuyên dùng", color: "sky" },
  { label: "Khuyến mãi", color: "pink" },
  { label: "Combo tiết kiệm", color: "violet" },
  { label: "Đặc sản", color: "amber" },
  { label: "Món chay", color: "lime" },
  { label: "Theo mùa", color: "teal" },
  { label: "Số lượng có hạn", color: "slate" },
];

/** Class tô mã hệ thống trong Admin (không hiện trên Site). */
export const LEGACY_PRODUCT_BADGE_CLASS = "bg-gray-500 text-white";

export function findProductBadge(label: string | undefined): ProductBadgeOption | undefined {
  const value = label?.trim();
  return value ? PRODUCT_BADGES.find((badge) => badge.label === value) : undefined;
}

export function findProductBadgeColor(key: string | undefined): ProductBadgeColor | undefined {
  return key ? PRODUCT_BADGE_COLORS.find((color) => color.key === key) : undefined;
}

/**
 * Mã loại món từ dữ liệu seed ("DISH", "ADD_ON", "BEVERAGE"...) cũng nằm ở cột badge nhưng không phải
 * nhãn cho khách xem: chữ IN HOA không dấu, có thể có gạch dưới.
 */
export function isSystemBadgeCode(label: string): boolean {
  return /^[A-Z][A-Z0-9_]*$/.test(label.trim());
}

/** Khóa màu thực dùng: màu đã chọn → màu mặc định của nhãn gợi ý cùng chữ → màu mặc định chung. */
export function resolveBadgeColorKey(label: string | undefined, colorKey: string | undefined): string {
  return findProductBadgeColor(colorKey)?.key ?? findProductBadge(label)?.color ?? DEFAULT_PRODUCT_BADGE_COLOR;
}

/** Nhãn hiển thị trên Site (chữ + class màu); undefined khi không có nhãn hoặc là mã hệ thống (ẩn). */
export function resolveProductBadge(
  label: string | undefined,
  colorKey: string | undefined,
): { label: string; className: string } | undefined {
  const text = label?.trim();
  if (!text || isSystemBadgeCode(text)) return undefined;

  const color = findProductBadgeColor(resolveBadgeColorKey(text, colorKey));
  return { label: text, className: color?.className ?? PRODUCT_BADGE_COLORS[0].className };
}
