/**
 * Danh sách badge (nhãn nổi bật) cố định của sản phẩm — Admin chỉ chọn từ đây,
 * mỗi nhãn một màu, Site tô đúng màu đó. Backend vẫn lưu badge dạng chữ
 * (`Product.Badge`, tối đa 64 ký tự) nên thêm/đổi nhãn chỉ cần sửa file này.
 *
 * Module thuần (không "use client") để cả Server Component của Site
 * (ProductDetail) lẫn form Admin import được. Dùng màu Tailwind cố định thay
 * vì `brand-*` vì Admin trỏ lại `--brand-*` sang bảng màu Admin — badge phải
 * cùng màu ở cả hai nơi.
 */
export type ProductBadgeOption = {
  /** Chữ lưu ở Backend và hiện trên Site. */
  label: string;
  /** Class nền + chữ của nhãn. */
  className: string;
};

export const PRODUCT_BADGES: readonly ProductBadgeOption[] = [
  { label: "Bán chạy", className: "bg-red-600 text-white" },
  { label: "Mới", className: "bg-emerald-600 text-white" },
  { label: "Đặc biệt", className: "bg-orange-500 text-white" },
  { label: "Khuyên dùng", className: "bg-sky-600 text-white" },
];

/** Badge gõ tay từ trước (không có trong danh sách): giữ chữ, tô xám đến khi Admin chọn lại. */
export const LEGACY_PRODUCT_BADGE_CLASS = "bg-gray-500 text-white";

export function findProductBadge(label: string | undefined): ProductBadgeOption | undefined {
  const value = label?.trim();
  return value ? PRODUCT_BADGES.find((badge) => badge.label === value) : undefined;
}

/** Class màu cho một badge bất kỳ (có trong danh sách → màu riêng, không → xám). */
export function getProductBadgeClassName(label: string): string {
  return findProductBadge(label)?.className ?? LEGACY_PRODUCT_BADGE_CLASS;
}
