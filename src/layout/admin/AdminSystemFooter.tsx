"use client";

import { CircleCheck } from "lucide-react";

import { useAdminAuth } from "@/features/admin-auth";

import { useAdminPreferences } from "./admin-preferences";

/**
 * Footer hệ thống dưới cùng, dùng chung cho mọi màn Admin: bên trái là thông báo ngắn của hệ thống
 * (`useAdminPreferences().notify`, tự mất sau vài giây); bên phải là vai trò + email đang đăng nhập.
 * Thông tin riêng của từng bản ghi (số dòng, tổng tiền...) nằm ở chân bảng của màn đó, không đặt ở đây.
 */
export function AdminSystemFooter() {
  const { user } = useAdminAuth();
  const { message } = useAdminPreferences();

  return (
    <footer
      role="contentinfo"
      className="sticky bottom-0 z-30 flex h-7 shrink-0 items-center gap-4 border-t border-admin-border bg-admin-surface px-3.5 text-admin-xs text-admin-textSecondary"
    >
      <span aria-live="polite" className="flex min-w-0 items-center gap-1.5">
        {message ? (
          <>
            <CircleCheck className="size-3.5 shrink-0 text-admin-success" aria-hidden="true" />
            <span className="truncate">{message}</span>
          </>
        ) : (
          <span className="truncate text-admin-muted">Sẵn sàng</span>
        )}
      </span>

      <span className="ml-auto flex min-w-0 items-center gap-3">
        {user && user.roles.length > 0 && (
          <span className="hidden truncate sm:inline">
            Vai trò: <span className="font-medium text-admin-text">{user.roles.join(", ")}</span>
          </span>
        )}
        {user?.email && <span className="truncate">{user.email}</span>}
      </span>
    </footer>
  );
}
