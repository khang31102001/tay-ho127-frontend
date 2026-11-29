import { ADMIN_LIST_PAGE_SIZE, adminApi } from "@/core/api/admin-api";
import type { PaginatedResult } from "@/core/api/api-types";

import type { ManagedProduct } from "../types/product.types";

/**
 * Admin → Catalog → Sản phẩm, gọi Backend /api/v1/catalog/products (quyền
 * products.*). Site đọc sản phẩm đang bán qua features/catalog-public.
 *
 * - `slug` để trống khi tạo → Backend tự sinh từ tên; để trống khi sửa → giữ slug cũ.
 * - `mediaIds`/`modifierGroupIds` là danh sách CÓ THỨ TỰ, gửi lên thay thế toàn bộ.
 * - `thumbnailMediaId` = ảnh đại diện (id media); Backend từ chối id không tồn tại / không phải ảnh.
 * - Xóa sản phẩm cũng gỡ nó khỏi mọi thực đơn (đơn hàng cũ giữ bản chụp riêng).
 * - `content` (mô tả chi tiết, HTML) không có trong danh sách để nhẹ payload.
 */

/** ProductResponse của Backend. */
type ProductDto = {
  id: string;
  name: string;
  slug: string;
  /** null = chưa phân loại (danh mục đã bị xóa). */
  categoryId: string | null;
  price: number;
  oldPrice: number | null;
  description: string | null;
  /** null ở danh sách — chỉ GET theo id mới trả nội dung. */
  content: string | null;
  isActive: boolean;
  badge: string | null;
  badgeColor?: string | null;
  rating: number | null;
  ratingCount: number | null;
  mediaIds: string[];
  modifierGroupIds: string[];
  thumbnailMediaId: string | null;
  thumbnailUrl: string | null;
};

function toManagedProduct(dto: ProductDto): ManagedProduct {
  return {
    id: dto.id,
    name: dto.name,
    slug: dto.slug,
    // "" = chưa phân loại: form bắt chọn lại danh mục, danh sách/Site hiển thị "Chưa phân loại".
    categoryId: dto.categoryId ?? "",
    price: dto.price,
    oldPrice: dto.oldPrice ?? undefined,
    description: dto.description ?? undefined,
    content: dto.content ?? undefined,
    status: dto.isActive ? "active" : "inactive",
    badge: dto.badge ?? undefined,
    badgeColor: dto.badgeColor ?? undefined,
    rating: dto.rating ?? undefined,
    ratingCount: dto.ratingCount ?? undefined,
    thumbnailMediaId: dto.thumbnailMediaId ?? undefined,
    thumbnailUrl: dto.thumbnailUrl ?? undefined,
    mediaIds: dto.mediaIds,
    modifierGroupIds: dto.modifierGroupIds,
  };
}

export type ProductUpsertInput = Omit<ManagedProduct, "id" | "thumbnailUrl">;

function toRequest(payload: ProductUpsertInput) {
  return {
    name: payload.name,
    slug: payload.slug.trim() || null,
    categoryId: payload.categoryId,
    price: payload.price,
    oldPrice: payload.oldPrice ?? null,
    description: payload.description?.trim() || null,
    // undefined (vd. CSV import dựng từ danh sách) → null = Backend giữ nguyên; "" = xóa.
    content: payload.content ?? null,
    isActive: payload.status === "active",
    badge: payload.badge?.trim() || null,
    // Không có nhãn thì không gửi màu (Backend cũng tự xóa màu khi bỏ nhãn).
    badgeColor: (payload.badge?.trim() && payload.badgeColor) || null,
    rating: payload.rating ?? null,
    ratingCount: payload.ratingCount ?? null,
    // Gửi id media (không gửi URL); null = không có ảnh đại diện.
    thumbnailMediaId: payload.thumbnailMediaId ?? null,
    mediaIds: payload.mediaIds,
    modifierGroupIds: payload.modifierGroupIds,
  };
}

export async function listProducts(): Promise<ManagedProduct[]> {
  const page = await adminApi.get<PaginatedResult<ProductDto>>("/catalog/products", {
    params: { pageSize: ADMIN_LIST_PAGE_SIZE },
  });
  return page.items.map(toManagedProduct);
}

export async function countProducts(): Promise<number> {
  return (await adminApi.get<PaginatedResult<ProductDto>>("/catalog/products", { params: { pageSize: 1 } })).totalItems;
}

export async function getProductById(id: string): Promise<ManagedProduct> {
  return toManagedProduct(await adminApi.get<ProductDto>(`/catalog/products/${id}`));
}

export async function createProduct(payload: ProductUpsertInput): Promise<ManagedProduct> {
  return toManagedProduct(await adminApi.post<ProductDto>("/catalog/products", toRequest(payload)));
}

export async function updateProduct(id: string, payload: ProductUpsertInput): Promise<ManagedProduct> {
  return toManagedProduct(await adminApi.put<ProductDto>(`/catalog/products/${id}`, toRequest(payload)));
}

export function deleteProduct(id: string): Promise<void> {
  return adminApi.delete<void>(`/catalog/products/${id}`);
}
