import { cn } from "@/core/utils/cn";
import { findProductBadge } from "@/features/catalog/products/constants/product-badges";

interface ProductBadgeProps {
  label: string;
  /** Vị trí, bo góc, cỡ chữ theo chỗ đặt (thẻ món, trang chi tiết...). Màu do danh sách badge quyết định. */
  className?: string;
}

/**
 * Badge (nhãn nổi bật) của món trên Site — chỉ hiện nhãn có trong danh sách badge
 * cố định, đúng màu của nhãn đó. Chữ khác (vd. mã loại món "DISH", "ADD_ON" từ dữ
 * liệu seed) không phải nhãn cho khách xem nên bị ẩn; Admin vẫn thấy để chọn lại.
 * Không "use client" để Server Component dùng được.
 */
export function ProductBadge({ label, className }: ProductBadgeProps) {
  const badge = findProductBadge(label);
  if (!badge) return null;

  return (
    <span className={cn("inline-block font-black leading-none", badge.className, className)}>{badge.label}</span>
  );
}
