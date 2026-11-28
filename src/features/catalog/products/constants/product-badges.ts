/**
 * Danh sách 10 badge (nhãn nổi bật, tiếng Việt) cố định của sản phẩm — Admin chỉ chọn từ đây,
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

/** Nhãn marketing cho khách xem — thứ tự này là thứ tự trong ô chọn của Admin. */
export const PRODUCT_BADGES: readonly ProductBadgeOption[] = [
  { label: "Bán chạy", className: "bg-red-600 text-white" },
  { label: "Mới", className: "bg-emerald-600 text-white" },
  { label: "Đặc biệt", className: "bg-orange-500 text-white" },
  { label: "Khuyên dùng", className: "bg-sky-600 text-white" },
  { label: "Khuyến mãi", className: "bg-pink-600 text-white" },
  { label: "Combo tiết kiệm", className: "bg-violet-600 text-white" },
  { label: "Đặc sản", className: "bg-amber-700 text-white" },
  { label: "Món chay", className: "bg-lime-700 text-white" },
  { label: "Theo mùa", className: "bg-teal-600 text-white" },
  { label: "Số lượng có hạn", className: "bg-slate-700 text-white" },
];

/**
 * Badge không có trong danh sách (gõ tay từ trước, hoặc mã loại món "DISH", "ADD_ON"
 * từ dữ liệu seed): Site ẩn hẳn; chỉ Admin thấy, tô xám để chọn lại hoặc bỏ nhãn.
 */
export const LEGACY_PRODUCT_BADGE_CLASS = "bg-gray-500 text-white";

export function findProductBadge(label: string | undefined): ProductBadgeOption | undefined {
  const value = label?.trim();
  return value ? PRODUCT_BADGES.find((badge) => badge.label === value) : undefined;
}
