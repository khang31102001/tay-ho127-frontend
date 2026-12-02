"use client";

import { DetailStatus, DetailTable } from "@/shared/admin/templates/DataExplorer/DetailTable";
import { formatCurrency } from "@/core/utils/format-currency";
import { useAsyncData } from "@/shared/hooks/useAsyncData";
import { listMedia } from "@/features/media";
import { listModifierGroups } from "@/features/catalog/modifier-groups";
import { listMenus } from "@/features/catalog/menus";
// Import thẳng service (không qua barrel menu-products): barrel đó import lại feature products nên sẽ tạo vòng phụ thuộc.
import { listMenuProducts } from "@/features/catalog/menu-products/services/menu-product.service";

import type { ManagedProduct } from "../types/product.types";

/**
 * Các tab liên quan dưới danh sách sản phẩm. Mỗi tab tự gọi API khi được mở (chỉ tab đang xem mới được vẽ),
 * nên chọn một sản phẩm không kéo theo lời gọi nào ngoài tab đang xem.
 */

export function ProductInfoTab({ product }: { product: ManagedProduct }) {
  return (
    <DetailTable
      columns={["Slug", "Giá", "Giá gốc", "Nhãn"]}
      rows={[
        [
          <span key="slug" className="font-mono">{product.slug}</span>,
          formatCurrency(product.price),
          product.oldPrice ? formatCurrency(product.oldPrice) : "—",
          product.badge ?? "—",
        ],
      ]}
    />
  );
}

export function ProductMenusTab({ product }: { product: ManagedProduct }) {
  // Chưa có API tra theo sản phẩm: tải danh sách liên kết menu–sản phẩm một lần khi mở tab rồi lọc ở trình duyệt.
  const data = useAsyncData(
    () => Promise.all([listMenuProducts(), listMenus()]),
    [product.id],
    { fallbackError: "Không thể tải các menu chứa sản phẩm." },
  );
  const [links, menus] = data.data ?? [[], []];
  const menuNameById = new Map(menus.map((menu) => [menu.id, menu.name]));

  const rows = links
    .filter((link) => link.productId === product.id)
    .map((link) => [
      menuNameById.get(link.menuId) ?? "Menu đã bị xóa",
      link.priceOverride !== undefined ? formatCurrency(link.priceOverride) : `${formatCurrency(product.price)} (giá gốc)`,
      link.isAvailable ? "Đang bán" : "Tạm hết",
    ]);

  return (
    <>
      <DetailStatus isLoading={data.isLoading} error={data.error} />
      {!data.isLoading && !data.error && (
        <DetailTable
          columns={["Menu", "Giá trong menu", "Tình trạng"]}
          rows={rows}
          emptyText="Sản phẩm chưa được gắn vào menu nào nên chưa hiện ở trang Thực đơn của website."
        />
      )}
    </>
  );
}

export function ProductModifiersTab({ product }: { product: ManagedProduct }) {
  const data = useAsyncData(listModifierGroups, [product.id], { fallbackError: "Không thể tải nhóm tùy chọn." });
  const rows = (data.data ?? [])
    .filter((group) => product.modifierGroupIds.includes(group.id))
    .map((group) => [
      group.name,
      group.selectionType === "single" ? "Chọn một" : "Chọn nhiều",
      group.isRequired ? "Bắt buộc" : "Tùy chọn",
      `${group.options.length} lựa chọn`,
    ]);

  return (
    <>
      <DetailStatus isLoading={data.isLoading} error={data.error} />
      {!data.isLoading && !data.error && (
        <DetailTable
          columns={["Nhóm tùy chọn", "Kiểu chọn", "Yêu cầu", "Số lựa chọn"]}
          rows={rows}
          emptyText="Sản phẩm này không có nhóm tùy chọn nào."
        />
      )}
    </>
  );
}

export function ProductImagesTab({ product }: { product: ManagedProduct }) {
  const data = useAsyncData(listMedia, [product.id], { fallbackError: "Không thể tải hình ảnh." });
  const mediaById = new Map((data.data ?? []).map((media) => [media.id, media]));
  const ids = [...new Set([...(product.thumbnailMediaId ? [product.thumbnailMediaId] : []), ...product.mediaIds])];

  const rows = ids.map((id) => {
    const media = mediaById.get(id);
    return [
      media?.fileName ?? "Ảnh không còn trong thư viện",
      id === product.thumbnailMediaId ? "Ảnh đại diện" : "Trong danh sách ảnh",
      media?.altText ?? "—",
    ];
  });

  return (
    <>
      <DetailStatus isLoading={data.isLoading} error={data.error} />
      {!data.isLoading && !data.error && (
        <DetailTable columns={["Tên file", "Vai trò", "Mô tả ảnh"]} rows={rows} emptyText="Sản phẩm chưa có ảnh nào." />
      )}
    </>
  );
}
