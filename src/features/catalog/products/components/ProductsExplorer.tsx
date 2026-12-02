"use client";

import { useMemo } from "react";

import { useNavigationRouter } from "@/providers/navigation-loading-provider";
import {
  DataExplorer,
  type DataExplorerColumn,
  type DataExplorerDetail,
  type DataExplorerMenuItem,
  type DataExplorerPanelGroups,
  type DataExplorerRowGroups,
} from "@/shared/admin/templates/DataExplorer/DataExplorer";
import { StatusBadge } from "@/shared/admin/templates/StatusBadge";
import { ExportButton } from "@/shared/admin/import-export/ExportButton";
import { ImportDialog } from "@/shared/admin/import-export/ImportDialog";
import { formatCurrency } from "@/core/utils/format-currency";
import { useAdminAuth } from "@/features/admin-auth";

import { useProductsExplorer, type ProductRow } from "../hooks/useProductsExplorer";
import { buildProductImportColumns } from "../import-export/product-import.config";
import { importProducts } from "../import-export/product-import.service";
import { buildProductExportRows, PRODUCT_EXPORT_COLUMNS } from "../import-export/product-export.service";
import {
  ProductImagesTab,
  ProductInfoTab,
  ProductMenusTab,
  ProductModifiersTab,
} from "./ProductRelatedTabs";

const columns: DataExplorerColumn<ProductRow>[] = [
  { key: "name", header: "Tên sản phẩm" },
  { key: "slug", header: "Slug" },
  { key: "categoryName", header: "Danh mục" },
  {
    key: "price",
    header: "Giá",
    align: "right",
    render: (row) => formatCurrency(row.price),
    exportValue: (row) => row.price,
  },
  {
    key: "mediaIds",
    header: "Media",
    render: (row) => `${row.mediaIds.length} file`,
    exportValue: (row) => row.mediaIds.length,
  },
  {
    key: "status",
    header: "Trạng thái",
    render: (row) => <StatusBadge status={row.status} />,
    exportValue: (row) => (row.status === "active" ? "Hoạt động" : "Ngừng hoạt động"),
  },
];

/** Lưới gom theo trạng thái: "Đang bán" mở sẵn, "Ngừng bán" thu gọn để món cũ không làm rối danh sách. */
const rowGroups: DataExplorerRowGroups<ProductRow> = {
  title: "Trạng thái",
  getKey: (row) => row.status,
  getLabel: (key) => (key === "active" ? "Đang bán" : "Ngừng bán"),
  defaultOpen: "first",
};

/** Các bảng liên quan dưới lưới: mỗi tab chỉ gọi API khi được mở. */
const productDetail: DataExplorerDetail<ProductRow> = {
  tabs: [
    { id: "menus", label: "Menu chứa sản phẩm", render: (product) => <ProductMenusTab product={product} /> },
    { id: "modifiers", label: "Tùy chọn món", render: (product) => <ProductModifiersTab product={product} /> },
    { id: "images", label: "Hình ảnh", render: (product) => <ProductImagesTab product={product} /> },
    { id: "info", label: "Thông tin", render: (product) => <ProductInfoTab product={product} /> },
  ],
  getTitle: (product) => product.name,
};

const UNCATEGORIZED_ID = "__uncategorized";

export function ProductsExplorer() {
  const { rows, categories, isLoading, loadError, handleDelete, reload } = useProductsExplorer();
  const { hasPermission } = useAdminAuth();
  const router = useNavigationRouter();

  // Import vừa tạo vừa cập nhật sản phẩm — cần cả 2 quyền.
  const canImport = hasPermission("products.create") && hasPermission("products.update");

  // Liên kết sản phẩm ↔ menu = thêm/sửa/xóa Menu-SP, cùng nhóm quyền sales-menus.*.
  const canLinkMenu = hasPermission("sales-menus.update");

  // Đang bán trước, ngừng bán sau (giữ thứ tự gốc trong từng nhóm) để các nhóm xếp liền nhau.
  const sortedRows = useMemo(
    () => [...rows].sort((a, b) => Number(b.status === "active") - Number(a.status === "active")),
    [rows],
  );

  // Nhóm dữ liệu (panel trái) = cây danh mục thật; chọn danh mục cha thì gồm cả sản phẩm của danh mục con.
  const panelGroups = useMemo<DataExplorerPanelGroups<ProductRow>>(() => {
    const childrenByParent = new Map<string | null, typeof categories>();
    for (const category of categories) {
      const parent = category.parentId && categories.some((candidate) => candidate.id === category.parentId) ? category.parentId : null;
      childrenByParent.set(parent, [...(childrenByParent.get(parent) ?? []), category]);
    }

    const options: DataExplorerPanelGroups<ProductRow>["options"] = [];
    const subtree = new Map<string, Set<string>>();

    function visit(parentId: string | null, depth: number): Set<string> {
      const collected = new Set<string>();
      const children = [...(childrenByParent.get(parentId) ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
      );
      for (const category of children) {
        options.push({ id: category.id, label: category.name, indent: depth });
        const ids = new Set<string>([category.id, ...visit(category.id, depth + 1)]);
        subtree.set(category.id, ids);
        ids.forEach((id) => collected.add(id));
      }
      return collected;
    }
    visit(null, 0);
    options.push({ id: UNCATEGORIZED_ID, label: "Chưa phân loại" });

    const knownIds = new Set(categories.map((category) => category.id));
    return {
      title: "Danh mục",
      options,
      belongsTo: (row, optionId) =>
        optionId === UNCATEGORIZED_ID ? !knownIds.has(row.categoryId) : (subtree.get(optionId)?.has(row.categoryId) ?? false),
    };
  }, [categories]);

  return (
    <div>
      <p className="mb-3 text-[13px] text-admin-textSecondary">
        Sản phẩm chỉ hiện ở trang <strong>Thực đơn</strong> của website khi đã được gắn vào một Menu. Chọn một sản phẩm rồi
        dùng <strong>Thao tác ▾ → Liên kết với menu</strong> để gắn sản phẩm vào menu.
      </p>

      <DataExplorer<ProductRow>
        title="Quản lý sản phẩm"
        columns={columns}
        rows={sortedRows}
        isLoading={isLoading}
        getRowId={(row) => row.id}
        getSearchableText={(row) => `${row.name} ${row.slug} ${row.categoryName}`}
        searchPlaceholder="Tìm sản phẩm..."
        createHref={hasPermission("products.create") ? "/admin/catalog/products/new" : undefined}
        createLabel="Thêm sản phẩm"
        editHref={(row) => `/admin/catalog/products/${row.id}`}
        onDelete={hasPermission("products.delete") ? handleDelete : undefined}
        loadError={loadError}
        emptyState="Chưa có sản phẩm nào."
        totalLabel="sản phẩm"
        onRetry={reload}
        groups={panelGroups}
        rowGroups={rowGroups}
        detail={productDetail}
        rowActions={(): DataExplorerMenuItem[] =>
          canLinkMenu
            ? [
                {
                  id: "link-menu",
                  label: "Liên kết với menu",
                  // Trang liên kết chưa nhận sẵn sản phẩm đang chọn — mở trang để chọn menu và sản phẩm.
                  onSelect: () => router.push("/admin/catalog/menu-products/new"),
                },
              ]
            : []
        }
        utilities={
          <>
            <ExportButton
              appearance="menu-item"
              label="Xuất file"
              fileName="san-pham.csv"
              columns={PRODUCT_EXPORT_COLUMNS}
              rows={buildProductExportRows(rows, categories)}
            />

            {canImport && (
              <ImportDialog
                appearance="menu-item"
                title="Nhập sản phẩm hàng loạt"
                triggerLabel="Nhập file"
                config={{
                  columns: buildProductImportColumns(categories),
                  onImport: async (validRows) => {
                    const outcome = await importProducts(validRows, rows);
                    await reload();
                    return outcome;
                  },
                }}
              />
            )}
          </>
        }
      />
    </div>
  );
}
