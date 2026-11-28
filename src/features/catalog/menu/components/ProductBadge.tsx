import { cn } from "@/core/utils/cn";
import { getProductBadgeClassName } from "@/features/catalog/products/constants/product-badges";

interface ProductBadgeProps {
  label: string;
  /** Vị trí, bo góc, cỡ chữ theo chỗ đặt (thẻ món, trang chi tiết...). Màu do danh sách badge quyết định. */
  className?: string;
}

/**
 * Badge (nhãn nổi bật) của món trên Site — màu lấy từ danh sách badge cố định
 * mà Admin chọn trong form Sản phẩm. Không "use client" để Server Component dùng được.
 */
export function ProductBadge({ label, className }: ProductBadgeProps) {
  return (
    <span className={cn("inline-block font-black leading-none", getProductBadgeClassName(label), className)}>
      {label}
    </span>
  );
}
