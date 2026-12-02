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
import { StatusBadge, statusFromIsActive } from "@/shared/admin/templates/StatusBadge";
import { useAdminAuth } from "@/features/admin-auth";

import type { ManagedUser } from "../types/user.types";
import { useUsersExplorer } from "../hooks/useUsersExplorer";
import { UserAccountTab, UserRolesTab, UserScopeTab } from "./UserRelatedTabs";

const columns: DataExplorerColumn<ManagedUser>[] = [
  { key: "fullName", header: "Họ tên" },
  { key: "email", header: "Email" },
  {
    key: "createdAtUtc",
    header: "Ngày tạo",
    render: (row) => new Date(row.createdAtUtc).toLocaleDateString("vi-VN"),
    exportValue: (row) => new Date(row.createdAtUtc).toLocaleDateString("vi-VN"),
  },
  {
    key: "isActive",
    header: "Trạng thái",
    render: (row) => <StatusBadge status={statusFromIsActive(row.isActive)} inactiveLabel="Đã khóa" />,
    exportValue: (row) => (row.isActive ? "Hoạt động" : "Đã khóa"),
  },
];

/** Nhóm dữ liệu (panel trái): lọc theo trạng thái tài khoản. */
const panelGroups: DataExplorerPanelGroups<ManagedUser> = {
  title: "Trạng thái",
  options: [
    { id: "active", label: "Đang hoạt động" },
    { id: "locked", label: "Đã khóa" },
  ],
  belongsTo: (row, optionId) => (optionId === "active" ? row.isActive : !row.isActive),
};

/** Lưới gom theo tháng tạo tài khoản (mới nhất trước); mở sẵn tháng đầu, các tháng khác bấm mới sổ ra. */
const rowGroups: DataExplorerRowGroups<ManagedUser> = {
  title: "Tháng tạo",
  getKey: (row) => row.createdAtUtc.slice(0, 7),
  getLabel: (key) => `Tháng ${key.slice(5, 7)}/${key.slice(0, 4)}`,
  defaultOpen: "first",
};

/** Các bảng liên quan dưới lưới: mỗi tab chỉ gọi API khi được mở. */
const userDetail: DataExplorerDetail<ManagedUser> = {
  tabs: [
    { id: "roles", label: "Vai trò đã gán", render: (user) => <UserRolesTab user={user} /> },
    { id: "scope", label: "Phòng ban / chi nhánh", render: (user) => <UserScopeTab user={user} /> },
    { id: "account", label: "Tài khoản", render: (user) => <UserAccountTab user={user} /> },
  ],
  getTitle: (user) => user.fullName,
};

export function UsersExplorer() {
  const { users, isLoading, loadError } = useUsersExplorer();
  const { hasPermission } = useAdminAuth();
  const router = useNavigationRouter();

  // Mới nhất trước để các nhóm theo tháng xếp liền nhau, tháng gần nhất ở trên.
  const sortedUsers = useMemo(
    () => [...users].sort((a, b) => b.createdAtUtc.localeCompare(a.createdAtUtc)),
    [users],
  );

  return (
    <DataExplorer<ManagedUser>
      title="Quản lý người dùng"
      columns={columns}
      rows={sortedUsers}
      isLoading={isLoading}
      getRowId={(row) => row.id}
      getSearchableText={(row) => `${row.fullName} ${row.email}`}
      searchPlaceholder="Tìm theo họ tên hoặc email..."
      createHref={hasPermission("users.create") ? "/admin/users/new" : undefined}
      createLabel="Thêm người dùng"
      editHref={(row) => `/admin/users/${row.id}`}
      loadError={loadError}
      emptyState="Chưa có người dùng nào."
      groups={panelGroups}
      rowGroups={rowGroups}
      detail={userDetail}
      rowActions={(user): DataExplorerMenuItem[] => {
        // Các thao tác này nằm ở trang sửa người dùng — mở thẳng tới đó, chỉ hiện khi tài khoản có quyền tương ứng.
        const items: DataExplorerMenuItem[] = [];
        const open = () => router.push(`/admin/users/${user.id}`);
        if (hasPermission("users.roles.manage")) items.push({ id: "roles", label: "Gán vai trò", onSelect: open });
        if (hasPermission("users.departments.manage") || hasPermission("users.brands.manage")) {
          items.push({ id: "scope", label: "Gán phòng ban, chi nhánh", onSelect: open });
        }
        if (hasPermission("users.reset-password")) items.push({ id: "reset", label: "Đặt lại mật khẩu", onSelect: open });
        return items;
      }}
    />
  );
}
