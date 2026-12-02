"use client";

import { useAdminPanelHost } from "@/shared/admin/templates/AdminPanelSlot";

/**
 * Khung panel "Nhóm dữ liệu" bên trái. Luôn có trong DOM để màn Explorer đưa nội dung vào (portal) nhưng chỉ hiện khi
 * có màn dùng nó và người dùng chưa ẩn. Màn nào không có nhóm dữ liệu/bộ lọc thì không thấy panel này.
 */
export function AdminGroupPanel() {
  const { setElement, isClaimed, isHidden, toggleHidden } = useAdminPanelHost();
  const isShown = isClaimed && !isHidden;

  return (
    <aside
      aria-label="Nhóm dữ liệu"
      className={`sticky top-[5.25rem] hidden h-[calc(100svh-6.5rem)] w-[208px] shrink-0 flex-col overflow-hidden border-r border-admin-border bg-admin-surface ${
        isShown ? "md:flex" : ""
      }`}
    >
      <div className="flex h-9 shrink-0 items-center justify-between pl-3.5 pr-1.5">
        <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-admin-muted">
          Nhóm dữ liệu
        </span>
        <button
          type="button"
          onClick={toggleHidden}
          aria-label="Ẩn nhóm dữ liệu"
          className="flex size-6 items-center justify-center rounded text-admin-muted outline-none transition-colors duration-admin hover:bg-admin-subtle hover:text-admin-text focus-visible:ring-2 focus-visible:ring-admin-focus"
        >
          ✕
        </button>
      </div>

      <div ref={setElement} className="flex min-h-0 flex-1 flex-col overflow-y-auto" />
    </aside>
  );
}
