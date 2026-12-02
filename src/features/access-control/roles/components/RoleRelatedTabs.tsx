"use client";

import { DetailStatus, DetailTable } from "@/shared/admin/templates/DataExplorer/DetailTable";
import { StatusBadge, statusFromIsActive } from "@/shared/admin/templates/StatusBadge";
import { listPermissions } from "@/features/access-control/permissions";
import { useAsyncData } from "@/shared/hooks/useAsyncData";

import { getRolePermissionIds } from "../services/role.service";
import type { ManagedRole } from "../types/role.types";

/** Tab "Quyền của vai trò": chỉ gọi API khi tab được mở. Hiện các quyền LÁ đã gán, kèm nhóm của chúng. */
export function RolePermissionsTab({ role }: { role: ManagedRole }) {
  const data = useAsyncData(
    () => Promise.all([getRolePermissionIds(role.id), listPermissions()]),
    [role.id],
    { fallbackError: "Không thể tải quyền của vai trò." },
  );
  const [permissionIds, permissions] = data.data ?? [[], []];

  const assigned = new Set(permissionIds);
  const nameById = new Map(permissions.map((permission) => [permission.id, permission.name]));
  const rows = permissions
    .filter((permission) => !permission.isGroup && assigned.has(permission.id))
    .map((permission) => [
      <span key={permission.id} className="font-mono">{permission.code}</span>,
      permission.name,
      permission.parentId ? (nameById.get(permission.parentId) ?? "—") : "—",
    ]);

  return (
    <>
      <DetailStatus isLoading={data.isLoading} error={data.error} />
      {!data.isLoading && !data.error && (
        <DetailTable columns={["Mã quyền", "Tên quyền", "Nhóm"]} rows={rows} emptyText="Vai trò này chưa có quyền nào." />
      )}
    </>
  );
}

export function RoleInfoTab({ role }: { role: ManagedRole }) {
  return (
    <DetailTable
      columns={["Mã", "Ngày tạo", "Trạng thái"]}
      rows={[
        [
          <span key="code" className="font-mono">{role.code}</span>,
          new Date(role.createdAtUtc).toLocaleString("vi-VN"),
          <StatusBadge key="status" status={statusFromIsActive(role.isActive)} />,
        ],
      ]}
    />
  );
}
