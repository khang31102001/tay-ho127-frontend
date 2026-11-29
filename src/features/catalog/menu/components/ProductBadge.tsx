import { cn } from "@/core/utils/cn";
import { resolveProductBadge } from "@/features/catalog/products/constants/product-badges";

interface ProductBadgeProps {
  label: string;
  /** Khóa màu Admin đã chọn (product.badgeColor); trống = màu mặc định theo nhãn. */
  color?: string;
  /** Vị trí, bo góc, cỡ chữ theo chỗ đặt (thẻ món, trang chi tiết...). Màu do bảng màu badge quyết định. */
  className?: string;
}

/**
 * Badge (nhãn nổi bật) của món trên Site — chữ Admin đặt (có sẵn hoặc tùy chỉnh), đúng màu đã chọn.
 * Mã loại món từ dữ liệu seed ("DISH", "ADD_ON"...) không phải nhãn cho khách xem nên bị ẩn.
 * Không "use client" để Server Component dùng được.
 */
export function ProductBadge({ label, color, className }: ProductBadgeProps) {
  const badge = resolveProductBadge(label, color);
  if (!badge) return null;

  return (
    <span className={cn("inline-block font-black leading-none", badge.className, className)}>{badge.label}</span>
  );
}
