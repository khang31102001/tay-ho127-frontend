"use client";

import { DetailStatus, DetailTable } from "@/shared/admin/templates/DataExplorer/DetailTable";
import { StatusBadge, statusFromIsActive } from "@/shared/admin/templates/StatusBadge";
import { listUserBrands, listUserDepartments } from "@/features/organization";
import { useAsyncData } from "@/shared/hooks/useAsyncData";

import { listUserRoles } from "../services/user.service";
import type { ManagedUser } from "../types/user.types";

/**
 * Các tab liên quan dưới danh sách người dùng. Mỗi tab tự gọi API khi được mở (chỉ tab đang xem mới được vẽ),
 * nên chọn một người dùng không kéo theo các lời gọi không cần thiết.
 */

export function UserRolesTab({ user }: { user: ManagedUser }) {
  const roles = useAsyncData(() => listUserRoles(user.id), [user.id], { fallbackError: "Không thể tải vai trò." });

  return (
    <>
      <DetailStatus isLoading={roles.isLoading} error={roles.error} />
      {!roles.isLoading && !roles.error && (
        <DetailTable
          columns={["Vai trò", "Mã"]}
          rows={(roles.data ?? []).map((role) => [role.roleName, <span key={role.roleId} className="font-mono">{role.roleCode}</span>])}
          emptyText="Người dùng này chưa được gán vai trò nào."
        />
      )}
    </>
  );
}

export function UserScopeTab({ user }: { user: ManagedUser }) {
  const scope = useAsyncData(
    () => Promise.all([listUserDepartments(user.id), listUserBrands(user.id)]),
    [user.id],
    { fallbackError: "Không thể tải phòng ban và chi nhánh." },
  );
  const [departments, brands] = scope.data ?? [[], []];

  return (
    <>
      <DetailStatus isLoading={scope.isLoading} error={scope.error} />
      {!scope.isLoading && !scope.error && (
        <DetailTable
          columns={["Loại", "Tên", "Mã"]}
          rows={[
            ...departments.map((item) => ["Phòng ban", item.departmentName, <span key={item.departmentId} className="font-mono">{item.departmentCode}</span>]),
            ...brands.map((item) => ["Chi nhánh", item.brandName, <span key={item.brandId} className="font-mono">{item.brandCode}</span>]),
          ]}
          emptyText="Chưa gán phòng ban hay chi nhánh nào."
        />
      )}
    </>
  );
}

export function UserAccountTab({ user }: { user: ManagedUser }) {
  return (
    <DetailTable
      columns={["Email", "Ngày tạo", "Trạng thái"]}
      rows={[
        [
          user.email,
          new Date(user.createdAtUtc).toLocaleString("vi-VN"),
          <StatusBadge key="status" status={statusFromIsActive(user.isActive)} inactiveLabel="Đã khóa" />,
        ],
      ]}
    />
  );
}
