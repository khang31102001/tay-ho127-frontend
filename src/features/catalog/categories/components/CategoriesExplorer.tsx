"use client";

import { useState } from "react";
import { ArrowUpDown } from "lucide-react";

import { DataExplorer, type DataExplorerColumn } from "@/shared/admin/templates/DataExplorer/DataExplorer";
import { StatusBadge } from "@/shared/admin/templates/StatusBadge";
import { adminButtonClassName } from "@/shared/admin/templates/formFieldClassName";
import { useAdminAuth } from "@/features/admin-auth";

import { getCategoryDeleteImpact } from "../services/category.service";

import { useCategoriesExplorer, type CategoryRow } from "../hooks/useCategoriesExplorer";
import { CategoriesReorderPanel } from "./CategoriesReorderPanel";

async function describeDeleteImpact(category: { id: string }) {
  const { childCount, productCount } = await getCategoryDeleteImpact(category.id);
  const effects = [
    childCount > 0 ? `${childCount} danh mục con sẽ được chuyển lên cấp trên` : null,
    productCount > 0 ? `${productCount} sản phẩm sẽ chuyển sang "Chưa phân loại"` : null,
  ].filter(Boolean);

  return effects.length > 0 ? `${effects.join("; ")}. Hành động này không thể hoàn tác.` : undefined;
}

const columns: DataExplorerColumn<CategoryRow>[] = [
  {
    key: "position",
    header: "STT",
    className: "w-20",
    sortValue: (row) => row.positionSortKey,
    render: (row) => <span className="font-bold tabular-nums text-brand-greenDark">{row.position}</span>,
  },
  {
    key: "name",
    header: "Tên danh mục",
    render: (row) => (
      <span style={{ paddingLeft: `${row.depth * 20}px` }} className="inline-flex items-center gap-1.5">
        {row.depth > 0 && <span className="text-brand-muted" aria-hidden="true">└</span>}
        {row.name}
      </span>
    ),
  },
  { key: "parentName", header: "Danh mục cha" },
  {
    key: "status",
    header: "Trạng thái",
    render: (row) => <StatusBadge status={row.status} />,
  },
];

export function CategoriesExplorer() {
  const { categories, rows, isLoading, loadError, handleDelete, reload } = useCategoriesExplorer();
  const { hasPermission } = useAdminAuth();
  const [isReordering, setIsReordering] = useState(false);
  const canReorder = hasPermission("categories.update") && categories.length > 1;

  if (isReordering) {
    return <CategoriesReorderPanel categories={categories} onSaved={reload} onClose={() => setIsReordering(false)} />;
  }

  return (
    <DataExplorer<CategoryRow>
      title="Quản lý danh mục"
      columns={columns}
      rows={rows}
      isLoading={isLoading}
      getRowId={(row) => row.id}
      getSearchableText={(row) => `${row.name} ${row.parentName}`}
      searchPlaceholder="Tìm danh mục..."
      createHref={hasPermission("categories.create") ? "/admin/catalog/categories/new" : undefined}
      createLabel="Thêm danh mục"
      editHref={(row) => `/admin/catalog/categories/${row.id}`}
      onDelete={hasPermission("categories.delete") ? handleDelete : undefined}
      getDeleteDescription={describeDeleteImpact}
      loadError={loadError}
      onRetry={reload}
      emptyState="Chưa có danh mục nào."
      totalLabel="danh mục"
      toolbarActions={
        canReorder ? (
          <button type="button" onClick={() => setIsReordering(true)} className={adminButtonClassName.outline}>
            <ArrowUpDown className="size-4" aria-hidden="true" />
            Sắp xếp thứ tự
          </button>
        ) : undefined
      }
    />
  );
}
