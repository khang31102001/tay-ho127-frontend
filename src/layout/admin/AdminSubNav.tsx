"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { resolveNavigationIcon, type AdminMenuTreeNode } from "@/features/navigation";
import { AdminFilterSlotTarget } from "@/shared/admin/templates/AdminFilterSlot";

import { isRouteActive } from "./admin-menu";

type AdminSubNavProps = {
  /** Module đang mở (cấp 1 của cây menu). */
  module: AdminMenuTreeNode;
  onClose?: () => void;
};

/** Màn con của module: mục có route → link; mục chỉ là tiêu đề nhóm (route null + có con) → heading + các con của nó. */
function renderItems(items: AdminMenuTreeNode[], pathname: string, depth = 0) {
  return items.map((item) => {
    if (!item.route && item.children.length > 0) {
      return (
        <div key={item.id} className="mt-2 flex flex-col gap-0.5">
          <span className="px-2.5 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-admin-muted">
            {item.name}
          </span>
          {renderItems(item.children, pathname, depth + 1)}
        </div>
      );
    }

    const isActive = isRouteActive(item.route, pathname);
    const Icon = resolveNavigationIcon(item.icon);

    return (
      <Link
        key={item.id}
        href={item.route ?? "#"}
        aria-current={isActive ? "page" : undefined}
        className={`flex h-8 items-center gap-2 rounded-admin px-2.5 text-admin-base outline-none transition-colors duration-admin focus-visible:ring-2 focus-visible:ring-admin-focus ${
          isActive
            ? "bg-admin-subtle font-semibold text-admin-text"
            : "text-admin-textSecondary hover:bg-admin-primaryLight hover:text-admin-text"
        }`}
      >
        {Icon && <Icon className="size-3.5 shrink-0" />}
        <span className="truncate">{item.name}</span>
      </Link>
    );
  });
}

/**
 * Panel "Nhóm dữ liệu": các màn con của module đang mở (lấy từ cây menu Backend, đã lọc quyền). Ẩn/hiện bằng nút ở
 * AdminHeader; module không có màn con thì shell không hiện panel này.
 */
export function AdminSubNav({ module, onClose }: AdminSubNavProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label={`Nhóm dữ liệu ${module.name}`}
      className="sticky top-[5.25rem] hidden h-[calc(100svh-6.5rem)] w-[200px] shrink-0 flex-col overflow-hidden border-r border-admin-border bg-admin-surface md:flex"
    >
      <div className="flex h-9 shrink-0 items-center justify-between pl-3.5 pr-1.5">
        <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-admin-muted">
          Nhóm dữ liệu
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Ẩn nhóm dữ liệu"
          className="flex size-6 items-center justify-center rounded text-admin-muted outline-none transition-colors duration-admin hover:bg-admin-subtle hover:text-admin-text focus-visible:ring-2 focus-visible:ring-admin-focus"
        >
          ✕
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-1.5 pb-3" aria-label={`Màn hình của ${module.name}`}>
        {renderItems(module.children, pathname)}
      </nav>

      {/* Bộ lọc của màn đang mở (Explorer tự đưa vào đây); không có thì ô này rỗng và tự ẩn. */}
      <AdminFilterSlotTarget className="flex flex-col gap-2 border-t border-admin-border px-3 py-3 empty:hidden" />
    </aside>
  );
}
