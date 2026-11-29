// Import thẳng type (không qua barrel @/features/modifier-groups) — barrel đó
// re-export cả Explorer/Editor admin "use client". Type-only import bị xóa
// hoàn toàn lúc build nên không ảnh hưởng bundle, nhưng đi thẳng path cho nhất
// quán quy ước toàn repo.
import type { ManagedModifierGroup } from "@/features/catalog/modifier-groups/types/modifier-group.types";

export interface MenuResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: MenuData;
}

export interface MenuData {
  menu: Menu;
}

export interface Menu {
  id: string;
  code?: string;
  name?: string;
  defaultCurrencyCode?: string;
  groups: MenuGroup[];
  isActive?: boolean;
}

export interface MenuGroup {
  code?: string;
  name?: string;
  slug?: string;
  sortOrder?: number;
  categories?: Category[];
}

export interface Category {
  id: string;
  code?: string;
  name?: string;
  slug?: string;
  sortOrder?: number;
  subCategories?: SubCategory[];
}

export interface SubCategory {
  id: string;
  code?: string;
  name?: string;
  slug?: string;
  sortOrder?: number;
  products?: Product[];
}

export interface Product {
  id: string;
  slug?: string;
  /** Giữ dạng {vi,en} để tương thích useMenuGrid.ts (product.name?.vi ?? ...), dù site chỉ có bản vi. */
  name?: {
    vi?: string;
    en?: string;
  } | null;
  productType?: string;
  price?: Price;
  imageUrl?: string | null;
  isActive?: boolean;
  /** "Thứ tự" của món trong menu (Liên kết Menu-SP) — trang Thực đơn hiển thị tăng dần theo giá trị này. */
  sortOrder?: number;
}

export interface Price {
  amount: number;
  currencyCode?: string;
}

// Helper type for UI mapping (Product card)
export type UiProduct = {
  id: number;
  /** ManagedProduct.id — định danh dùng cho giỏ hàng/đơn hàng (CartProduct.productId). */
  productId: string;
  /** ManagedProduct.slug — đường dẫn trang chi tiết `/thuc-don/[slug]`. */
  slug: string;
  name: string;
  category: "Món mặn" | "Món chay" | "Ăn kèm" | "Đồ uống" | string;
  price: number;
  oldPrice?: number;
  badge?: string;
  /** Khóa màu nhãn (xem product-badges.ts). */
  badgeColor?: string;
  rating: number;
  ratingCount: number;
  image: string;
  /** Mô tả ngắn (chữ thường) — card Thực đơn cắt 1–2 dòng, ẩn trên điện thoại. */
  description?: string;
  /** Danh mục cấp 2 của món (cột lọc ở /thuc-don); chỉ có ở dữ liệu từ `fetchMenuSections`. */
  categoryId?: string;
  categoryName?: string;
};

/** Một thực đơn bán (Menu của Backend) = một section ở /thuc-don. */
export interface MenuSectionData {
  id: string;
  code: string;
  name: string;
  items: UiProduct[];
}

/**
 * Dữ liệu hiển thị cho trang chi tiết sản phẩm (`/thuc-don/[slug]`).
 * Khác `UiProduct` ở chỗ `id` là định danh thật (string) thay vì số thứ tự,
 * vì trang chi tiết được truy cập trực tiếp qua slug, không có vị trí trong danh sách.
 *
 * `modifierGroups` lấy từ ManagedProduct.modifierGroupIds (features/modifier-groups)
 * — chỉ import type (không kéo runtime code Admin vào bundle Site), rỗng nếu
 * món không có modifier nào.
 */
export type ProductDetail = Omit<UiProduct, "id" | "productId"> & {
  id: string;
  /** Ảnh trang chi tiết, luôn có ít nhất 1 phần tử; >= 2 phần tử thì UI hiện gallery. `image` vẫn là ảnh đại diện (dùng cho giỏ hàng). */
  images: string[];
  /** Mô tả ngắn (chữ thường). */
  description?: string;
  /** Mô tả chi tiết (HTML) — chỉ tải ở trang chi tiết, Site vẫn sanitize trước khi render. */
  content?: string;
  modifierGroups: ManagedModifierGroup[];
};
