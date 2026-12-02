"use client";

import { useMemo } from "react";

import {
  DataExplorer,
  type DataExplorerColumn,
  type DataExplorerDetail,
  type DataExplorerPanelGroups,
  type DataExplorerRowGroups,
} from "@/shared/admin/templates/DataExplorer/DataExplorer";
import { DetailTable } from "@/shared/admin/templates/DataExplorer/DetailTable";
import { StatusBadge, statusFromIsActive } from "@/shared/admin/templates/StatusBadge";
import { useAdminAuth } from "@/features/admin-auth";

import { usePermissionsExplorer } from "../hooks/usePermissionsExplorer";
import type { PermissionRow } from "../utils/permission-tree";

const INDENT_PX_PER_LEVEL = 20;

/**
 * Cây quyền Module → Nhóm → Quyền được dùng làm hai tầng gom:
 * - Nhóm dữ liệu (panel trái) = Module (gốc cây): chọn module thì chỉ còn quyền thuộc module đó.
 * - Lưới gom theo Nhóm (con của module): bấm tiêu đề nhóm mới sổ các quyền bên trong.
 * Tra cứu module/nhóm của từng dòng dựng một lần từ danh sách đã tải (không gọi thêm API).
 */
function buildPermissionGrouping(rows: PermissionRow[]) {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const moduleOf = new Map<string, string>();
  const sectionOf = new Map<string, string>();

  for (const row of rows) {
    const chain: PermissionRow[] = [row];
    const seen = new Set<string>([row.id]);
    let cursor: PermissionRow = row;
    while (cursor.parentId && byId.has(cursor.parentId) && !seen.has(cursor.parentId)) {
      cursor = byId.get(cursor.parentId) as PermissionRow;
      seen.add(cursor.id);
      chain.push(cursor);
    }
    moduleOf.set(row.id, chain[chain.length - 1].id);
    // Nhóm = con trực tiếp của module (hoặc chính dòng đó nếu nó là module / nhóm cấp 1).
    sectionOf.set(row.id, chain.length >= 3 ? chain[chain.length - 2].id : row.id);
  }

  return { byId, moduleOf, sectionOf };
}

const columns: DataExplorerColumn<PermissionRow>[] = [
  {
    key: "name",
    header: "Nhóm / Quyền",
    render: (row) => (
      <span
        // Tiêu đề nhóm ở trên đã thể hiện cấp nhóm, nên thụt lề tính từ nhóm trở xuống.
        style={{ paddingLeft: Math.max(0, row.depth - 1) * INDENT_PX_PER_LEVEL }}
        className={row.isGroup ? "font-semibold text-admin-text" : undefined}
      >
        {row.name}
      </span>
    ),
  },
  { key: "code", header: "Mã", className: "font-mono text-[13px]" },
  {
    key: "isGroup",
    header: "Loại",
    render: (row) => (row.isGroup ? "Nhóm" : "Quyền"),
    exportValue: (row) => (row.isGroup ? "Nhóm" : "Quyền"),
  },
  {
    key: "isActive",
    header: "Trạng thái",
    render: (row) => <StatusBadge status={statusFromIsActive(row.isActive)} />,
    exportValue: (row) => (row.isActive ? "Hoạt động" : "Ngừng hoạt động"),
  },
];

const detail: DataExplorerDetail<PermissionRow> = {
  tabs: [
    {
      id: "info",
      label: "Thông tin",
      render: (row) => (
        <DetailTable
          columns={["Mã", "Loại", "Thuộc nhóm", "Thứ tự", "Trạng thái"]}
          rows={[
            [
              <span key="code" className="font-mono">{row.code}</span>,
              row.isGroup ? "Nhóm (chỉ để sắp xếp)" : "Quyền (được kiểm tra khi gọi API)",
              row.parentName ?? "—",
              row.sortOrder,
              <StatusBadge key="status" status={statusFromIsActive(row.isActive)} />,
            ],
          ]}
        />
      ),
    },
  ],
  getTitle: (row) => row.name,
};

export function PermissionsExplorer() {
  const { permissions, isLoading, loadError, handleDelete } = usePermissionsExplorer();
  const { hasPermission } = useAdminAuth();

  const { panelGroups, rowGroups } = useMemo(() => {
    const { byId, moduleOf, sectionOf } = buildPermissionGrouping(permissions);

    const panel: DataExplorerPanelGroups<PermissionRow> = {
      title: "Module",
      options: permissions.filter((row) => row.depth === 0).map((row) => ({ id: row.id, label: row.name })),
      belongsTo: (row, optionId) => moduleOf.get(row.id) === optionId,
    };

    const groupsByRow: DataExplorerRowGroups<PermissionRow> = {
      title: "Nhóm quyền",
      getKey: (row) => sectionOf.get(row.id) ?? row.id,
      getLabel: (key) => byId.get(key)?.name ?? key,
      defaultOpen: "none",
    };

    return { panelGroups: panel, rowGroups: groupsByRow };
  }, [permissions]);

  return (
    <DataExplorer<PermissionRow>
      title="Quản lý quyền"
      columns={columns}
      rows={permissions}
      isLoading={isLoading}
      getRowId={(row) => row.id}
      getSearchableText={(row) => `${row.code} ${row.name} ${row.parentName ?? ""}`}
      searchPlaceholder="Tìm theo mã, tên hoặc nhóm..."
      createHref={hasPermission("permissions.create") ? "/admin/permissions/new" : undefined}
      createLabel="Thêm quyền / nhóm"
      editHref={(row) => `/admin/permissions/${row.id}`}
      onDelete={hasPermission("permissions.delete") ? handleDelete : undefined}
      loadError={loadError}
      emptyState="Chưa có quyền nào."
      groups={panelGroups}
      rowGroups={rowGroups}
      detail={detail}
    />
  );
}
