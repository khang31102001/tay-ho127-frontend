"use client";

import { useNavigationRouter } from "@/providers/navigation-loading-provider";
import {
  DataExplorer,
  type DataExplorerColumn,
  type DataExplorerDetail,
  type DataExplorerMenuItem,
  type DataExplorerPanelGroups,
} from "@/shared/admin/templates/DataExplorer/DataExplorer";
import { StatusBadge, statusFromIsActive } from "@/shared/admin/templates/StatusBadge";
import { useAdminAuth } from "@/features/admin-auth";

import type { ManagedRole } from "../types/role.types";
import { useRolesExplorer } from "../hooks/useRolesExplorer";
import { RoleInfoTab, RolePermissionsTab } from "./RoleRelatedTabs";

const columns: DataExplorerColumn<ManagedRole>[] = [
  { key: "name", header: "Tên vai trò" },
  { key: "code", header: "Mã", className: "font-mono text-[13px]" },
  {
    key: "isActive",
    header: "Trạng thái",
    render: (row) => <StatusBadge status={statusFromIsActive(row.isActive)} />,
    exportValue: (row) => (row.isActive ? "Đang dùng" : "Ngừng dùng"),
  },
];

/** Nhóm dữ liệu (panel trái): lọc theo trạng thái vai trò. */
const panelGroups: DataExplorerPanelGroups<ManagedRole> = {
  title: "Trạng thái",
  options: [
    { id: "active", label: "Đang dùng" },
    { id: "inactive", label: "Ngừng dùng" },
  ],
  belongsTo: (row, optionId) => (optionId === "active" ? row.isActive : !row.isActive),
};

/** Các bảng liên quan dưới lưới: quyền của vai trò chỉ được tải khi tab được mở. */
const roleDetail: DataExplorerDetail<ManagedRole> = {
  tabs: [
    { id: "permissions", label: "Quyền của vai trò", render: (role) => <RolePermissionsTab role={role} /> },
    { id: "info", label: "Thông tin", render: (role) => <RoleInfoTab role={role} /> },
  ],
  getTitle: (role) => role.name,
};

export function RolesExplorer() {
  const { roles, isLoading, loadError, handleDelete } = useRolesExplorer();
  const { hasPermission } = useAdminAuth();
  const router = useNavigationRouter();

  return (
    <DataExplorer<ManagedRole>
      title="Quản lý vai trò"
      columns={columns}
      rows={roles}
      isLoading={isLoading}
      getRowId={(row) => row.id}
      getSearchableText={(row) => `${row.name} ${row.code}`}
      searchPlaceholder="Tìm vai trò..."
      createHref={hasPermission("roles.create") ? "/admin/roles/new" : undefined}
      createLabel="Thêm vai trò"
      editHref={(row) => `/admin/roles/${row.id}`}
      onDelete={hasPermission("roles.delete") ? handleDelete : undefined}
      loadError={loadError}
      emptyState="Chưa có vai trò nào."
      groups={panelGroups}
      detail={roleDetail}
      rowActions={(role): DataExplorerMenuItem[] =>
        // Bộ chọn quyền của vai trò nằm ở trang sửa vai trò.
        hasPermission("roles.permissions.manage")
          ? [{ id: "permissions", label: "Gán quyền cho vai trò", onSelect: () => router.push(`/admin/roles/${role.id}`) }]
          : []
      }
    />
  );
}
