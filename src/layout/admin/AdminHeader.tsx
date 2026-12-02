"use client";

import { usePathname } from "next/navigation";
import { PanelLeft } from "lucide-react";

import type { AdminMenuTreeNode } from "@/features/navigation";
import { useAdminPanelHost } from "@/shared/admin/templates/AdminPanelSlot";

import { findActiveTrail } from "./admin-menu";

type AdminHeaderProps = {
  menuItems: AdminMenuTreeNode[];
};

/**
 * Header ngữ cảnh module: đường dẫn (Module / Màn hình) lấy từ cây menu theo route hiện tại + nút ẩn/hiện panel
 * "Nhóm dữ liệu" (chỉ hiện khi màn đang mở có panel). Tính năng chung của cả hệ thống (cỡ chữ, ngôn ngữ, đăng xuất,
 * version) nằm ở AdminSystemBar.
 */
export function AdminHeader({ menuItems }: AdminHeaderProps) {
  const pathname = usePathname();
  const { isClaimed, isHidden, toggleHidden } = useAdminPanelHost();
  const trail = findActiveTrail(menuItems, pathname);
  const isPanelOpen = !isHidden;

  return (
    <div className="flex h-10 shrink-0 items-center gap-2 border-b border-admin-border bg-admin-bg px-4 text-admin-sm">
      {isClaimed && (
        <button
          type="button"
          onClick={toggleHidden}
          aria-pressed={isPanelOpen}
          aria-label={isPanelOpen ? "Ẩn nhóm dữ liệu" : "Hiện nhóm dữ liệu"}
          title={isPanelOpen ? "Ẩn nhóm dữ liệu" : "Hiện nhóm dữ liệu"}
          className={`hidden size-7 items-center justify-center rounded-admin text-admin-textSecondary outline-none transition-colors duration-admin hover:bg-admin-subtle hover:text-admin-text focus-visible:ring-2 focus-visible:ring-admin-focus md:flex ${
            isPanelOpen ? "bg-admin-subtle text-admin-text" : ""
          }`}
        >
          <PanelLeft className="size-4" />
        </button>
      )}

      <nav aria-label="Đường dẫn" className="flex min-w-0 items-center gap-1.5 text-admin-textSecondary">
        {trail.length === 0 ? (
          <span className="font-medium text-admin-text">Quản trị</span>
        ) : (
          trail.map((node, index) => (
            <span key={node.id} className="flex min-w-0 items-center gap-1.5">
              {index > 0 && <span aria-hidden="true">/</span>}
              <span
                className={`truncate ${index === trail.length - 1 ? "font-medium text-admin-text" : ""}`}
                aria-current={index === trail.length - 1 ? "page" : undefined}
              >
                {node.name}
              </span>
            </span>
          ))
        )}
      </nav>
    </div>
  );
}
