"use client";

import Link from "next/link";
import { ArrowUpDown } from "lucide-react";

import {
  DataExplorer,
  DataExplorerFilterSelect,
  type DataExplorerColumn,
} from "@/shared/admin/templates/DataExplorer/DataExplorer";
import { adminButtonClassName } from "@/shared/admin/templates/formFieldClassName";
import { useAdminAuth } from "@/features/admin-auth";
import { formatCurrency } from "@/core/utils/format-currency";

import { ALL_MENUS, useMenuProductsExplorer } from "../hooks/useMenuProductsExplorer";
import type { ManagedMenuProductRow } from "../types/menu-product.types";

const columns: DataExplorerColumn<ManagedMenuProductRow>[] = [
  {
    key: "position",
    header: "STT",
    align: "right",
    className: "w-16",
    render: (row) => <span className="font-bold tabular-nums text-brand-greenDark">{row.position}</span>,
  },
  { key: "menuName", header: "Thực đơn" },
  { key: "productName", header: "Sản phẩm" },
  {
    key: "effectivePrice",
    header: "Giá áp dụng",
    align: "right",
    render: (row) => formatCurrency(row.effectivePrice),
  },
  {
    key: "isAvailable",
    header: "Tình trạng",
    render: (row) => (
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-bold ${
          row.isAvailable
            ? "bg-brand-green/10 text-brand-greenDark"
            : "bg-brand-muted/10 text-brand-muted"
        }`}
      >
        {row.isAvailable ? "Còn hàng" : "Hết hàng"}
      </span>
    ),
  },
];

export function MenuProductsExplorer() {
  const { rows, menus, menuFilter, setMenuFilter, isLoading, loadError, handleDelete } = useMenuProductsExplorer();
  const { hasPermission } = useAdminAuth();
  const canReorder = hasPermission("sales-menus.update") && menuFilter !== ALL_MENUS;

  return (
    <DataExplorer<ManagedMenuProductRow>
      title="Liên kết Thực đơn ↔ Sản phẩm"
      columns={columns}
      rows={rows}
      isLoading={isLoading}
      getRowId={(row) => row.id}
      getSearchableText={(row) => `${row.menuName} ${row.productName}`}
      searchPlaceholder="Tìm theo thực đơn hoặc sản phẩm..."
      createHref={hasPermission("sales-menus.create") ? "/admin/catalog/menu-products/new" : undefined}
      createLabel="Thêm liên kết"
      editHref={(row) => `/admin/catalog/menu-products/${row.id}`}
      onDelete={hasPermission("sales-menus.delete") ? handleDelete : undefined}
      loadError={loadError}
      emptyState="Chưa có liên kết nào."
      filters={
        <DataExplorerFilterSelect
          ariaLabel="Lọc theo thực đơn"
          value={menuFilter}
          onChange={setMenuFilter}
          options={[
            { value: ALL_MENUS, label: "Tất cả thực đơn" },
            ...menus.map((menu) => ({ value: menu.id, label: menu.name })),
          ]}
        />
      }
      toolbarActions={
        canReorder ? (
          <Link
            href={`/admin/catalog/menus/${menuFilter}`}
            title="Kéo-thả sắp xếp món của thực đơn đang lọc"
            className={adminButtonClassName.outline}
          >
            <ArrowUpDown className="size-4" aria-hidden="true" />
            Sắp xếp món
          </Link>
        ) : undefined
      }
    />
  );
}
