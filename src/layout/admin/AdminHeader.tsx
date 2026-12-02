"use client";

import { usePathname } from "next/navigation";
import { PanelLeft } from "lucide-react";

import type { AdminMenuTreeNode } from "@/features/navigation";

import { findActiveTrail } from "./admin-menu";

type AdminHeaderProps = {
  menuItems: AdminMenuTreeNode[];
  /** Module đang mở có màn con nên có panel "Nhóm dữ liệu" để ẩn/hiện. */
  hasSubNav?: boolean;
  isSubNavOpen?: boolean;
  onToggleSubNav?: () => void;
};

/**
 * Header ngữ cảnh module: đường dẫn (Module / Màn hình) lấy từ cây menu theo route hiện tại + nút ẩn/hiện panel
 * "Nhóm dữ liệu". Tính năng chung của cả hệ thống (cỡ chữ, ngôn ngữ, đăng xuất, version) nằm ở AdminSystemBar.
 */
export function AdminHeader({ menuItems, hasSubNav = false, isSubNavOpen = true, onToggleSubNav }: AdminHeaderProps) {
  const pathname = usePathname();
  const trail = findActiveTrail(menuItems, pathname);

  return (
    <div className="flex h-10 shrink-0 items-center gap-2 border-b border-admin-border bg-admin-bg px-4 text-admin-sm">
      {hasSubNav && (
        <button
          type="button"
          onClick={onToggleSubNav}
          aria-pressed={isSubNavOpen}
          aria-label={isSubNavOpen ? "Ẩn nhóm dữ liệu" : "Hiện nhóm dữ liệu"}
          title={isSubNavOpen ? "Ẩn nhóm dữ liệu" : "Hiện nhóm dữ liệu"}
          className={`hidden size-7 items-center justify-center rounded-admin text-admin-textSecondary outline-none transition-colors duration-admin hover:bg-admin-subtle hover:text-admin-text focus-visible:ring-2 focus-visible:ring-admin-focus md:flex ${
            isSubNavOpen ? "bg-admin-subtle text-admin-text" : ""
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
