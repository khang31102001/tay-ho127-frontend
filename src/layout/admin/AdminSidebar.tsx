"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronsLeft, ChevronsRight } from "lucide-react";

import type { ReactNode } from "react";

import { useAdminAuth } from "@/features/admin-auth";
import { resolveNavigationIcon, type AdminMenuTreeNode } from "@/features/navigation";

import { containsActiveRoute, firstRoute, isRouteActive } from "./admin-menu";

type SidebarSection = {
  /** Để trống nếu không cần hiển thị heading. */
  title?: string;
  items: AdminMenuTreeNode[];
};

/**
 * Dựng section/group từ cây menu Backend cho DRAWER MOBILE: item gốc KHÔNG có children => 1 link đứng một mình,
 * gom chung với các item gốc không-children liền kề thành 1 "section không tiêu đề"; item gốc CÓ children =>
 * section có tiêu đề = tên của chính nó, items = children. Quy tắc dựa trên cấu trúc cây, không hard-code theo tên menu.
 */
function groupSidebarSections(items: AdminMenuTreeNode[]): SidebarSection[] {
  const sections: SidebarSection[] = [];
  let pendingUngrouped: AdminMenuTreeNode[] = [];

  function flushPending() {
    if (pendingUngrouped.length > 0) {
      sections.push({ items: pendingUngrouped });
      pendingUngrouped = [];
    }
  }

  items.forEach((item) => {
    if (item.children && item.children.length > 0) {
      flushPending();
      sections.push({ title: item.name, items: item.children });
    } else {
      pendingUngrouped.push(item);
    }
  });

  flushPending();

  return sections;
}

type AdminSidebarProps = {
  /** Cây menu theo quyền (shell tải một lần, dùng chung cho sidebar, header và panel nhóm dữ liệu). */
  menuItems: AdminMenuTreeNode[];
  isLoading?: boolean;
  loadError?: string | null;
  /** Trạng thái mở của drawer trên mobile. Không ảnh hưởng desktop (luôn hiện). */
  isOpen?: boolean;
  onClose?: () => void;
  /** Desktop: chỉ hiện icon. Drawer mobile luôn hiện đầy đủ. */
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
};

/**
 * Sidebar Admin — cây menu lấy từ Backend (GET /navigation/me), đã lọc sẵn theo quyền của admin đang đăng nhập.
 * Desktop: thanh module tối; module có màn con thì sổ ra/thu lại ngay dưới nó (chỉ module đang dùng mới mở). Panel "Nhóm dữ liệu"
 * bên cạnh KHÔNG phải menu — đó là bộ lọc theo nhóm của màn đang mở (AdminGroupPanel). Mobile: drawer đầy đủ cây menu. Thêm/sửa mục menu ở Admin → Hệ thống → Menu quản trị, không sửa code.
 */
export function AdminSidebar({
  menuItems,
  isLoading = false,
  loadError = null,
  isOpen = false,
  onClose,
  isCollapsed = false,
  onToggleCollapse,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { user } = useAdminAuth();
  const [openGroupTitles, setOpenGroupTitles] = useState<Set<string>>(new Set());
  // Desktop: module nào đang sổ ra (hiện các màn con). Module chứa trang hiện tại tự sổ, người dùng vẫn thu lại được.
  const [openModuleIds, setOpenModuleIds] = useState<Set<string>>(new Set());

  // Đóng drawer mobile khi đổi route.
  useEffect(() => {
    onClose?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const sections = groupSidebarSections(menuItems);
  const activeGroupTitle =
    sections.find(
      (section) => section.title && section.items.some((item) => isRouteActive(item.route, pathname)),
    )?.title ?? null;

  // Drawer mobile: route đang active nằm trong group nào thì group đó tự mở (người dùng vẫn đóng lại được).
  useEffect(() => {
    if (!activeGroupTitle) return;
    setOpenGroupTitles((prev) =>
      prev.has(activeGroupTitle) ? prev : new Set(prev).add(activeGroupTitle),
    );
  }, [activeGroupTitle]);

  const activeModuleId = menuItems.find((item) => containsActiveRoute(item, pathname))?.id ?? null;

  useEffect(() => {
    if (!activeModuleId) return;
    setOpenModuleIds((prev) => (prev.has(activeModuleId) ? prev : new Set(prev).add(activeModuleId)));
  }, [activeModuleId]);

  function toggleModule(id: string) {
    setOpenModuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleGroup(title: string) {
    setOpenGroupTitles((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }

  function renderDrawerItem(item: AdminMenuTreeNode) {
    const isActive = isRouteActive(item.route, pathname);
    const Icon = resolveNavigationIcon(item.icon);

    return (
      <Link
        key={item.id}
        href={item.route ?? "#"}
        className={`flex items-center gap-2.5 rounded-admin px-3 py-2.5 text-admin-base font-semibold transition-colors duration-admin ${
          isActive
            ? "bg-admin-subtle text-admin-text"
            : "text-admin-textSecondary hover:bg-admin-primaryLight hover:text-admin-text"
        }`}
      >
        {Icon && <Icon className="size-[18px] shrink-0" />}
        <span className="truncate">{item.name}</span>
      </Link>
    );
  }

  function renderDrawerNav() {
    return (
      <nav className="flex flex-col gap-4 px-3 pb-6" aria-label="Điều hướng quản trị">
        {isLoading && <span className="px-3 text-admin-sm text-admin-textSecondary">Đang tải menu...</span>}
        {loadError && <span className="px-3 text-admin-sm text-admin-dangerText">{loadError}</span>}

        {sections.map((section, sectionIndex) => {
          const sectionKey = section.title ?? `section-${sectionIndex}`;
          const items = section.items.map((item) => renderDrawerItem(item));

          if (!section.title) {
            return (
              <div key={sectionKey} className="flex flex-col gap-1">
                {items}
              </div>
            );
          }

          const groupTitle = section.title;
          const isGroupOpen = openGroupTitles.has(groupTitle);

          return (
            <div key={sectionKey} className="flex flex-col">
              <button
                type="button"
                onClick={() => toggleGroup(groupTitle)}
                aria-expanded={isGroupOpen}
                className="flex items-center justify-between rounded-admin px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-admin-textSecondary transition-colors duration-admin hover:text-admin-text"
              >
                <span className="truncate">{groupTitle}</span>
                <ChevronDown
                  className={`size-4 shrink-0 transition-transform duration-200 ${isGroupOpen ? "" : "-rotate-90"}`}
                />
              </button>

              {/* grid-rows 0fr↔1fr: animate chiều cao theo nội dung thật, không cần đo px. */}
              <div
                className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                  isGroupOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="flex flex-col gap-1">{items}</div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>
    );
  }

  /** Màn con của module (đã sổ ra): link; mục chỉ là tiêu đề nhóm (route null + có con) → heading + các con. */
  function renderModuleChildren(items: AdminMenuTreeNode[]): ReactNode {
    return items.map((child) => {
      if (!child.route && child.children.length > 0) {
        return (
          <div key={child.id} className="mt-1.5 flex flex-col gap-0.5">
            <span className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-admin-railMuted">
              {child.name}
            </span>
            {renderModuleChildren(child.children)}
          </div>
        );
      }

      const isActive = isRouteActive(child.route, pathname);
      const ChildIcon = resolveNavigationIcon(child.icon);

      return (
        <Link
          key={child.id}
          href={child.route ?? "#"}
          aria-current={isActive ? "page" : undefined}
          className={`flex h-8 items-center gap-2 rounded-admin px-2.5 text-admin-sm outline-none transition-colors duration-admin focus-visible:ring-2 focus-visible:ring-admin-focus ${
            isActive
              ? "bg-admin-surface font-semibold text-admin-text"
              : "text-admin-railMuted hover:bg-admin-railBorder hover:text-white"
          }`}
        >
          {ChildIcon && <ChildIcon className="size-3.5 shrink-0" />}
          <span className="truncate">{child.name}</span>
        </Link>
      );
    });
  }

  function renderModule(item: AdminMenuTreeNode) {
    const isActive = containsActiveRoute(item, pathname);
    const Icon = resolveNavigationIcon(item.icon);
    const hasChildren = item.children.length > 0;
    const iconNode = Icon ? (
      <Icon className="size-4 shrink-0" />
    ) : (
      <span className="flex size-4 shrink-0 items-center justify-center text-admin-xs">{item.name.charAt(0)}</span>
    );

    // Thanh thu gọn (chỉ icon) hoặc module không có màn con: link thẳng.
    if (isCollapsed || !hasChildren) {
      return (
        <Link
          key={item.id}
          href={firstRoute(item) ?? "#"}
          title={isCollapsed ? item.name : undefined}
          aria-label={isCollapsed ? item.name : undefined}
          aria-current={isActive ? "page" : undefined}
          className={`flex h-9 items-center gap-2.5 rounded-admin text-admin-base outline-none transition-colors duration-admin focus-visible:ring-2 focus-visible:ring-admin-focus ${
            isCollapsed ? "justify-center px-0" : "px-2.5"
          } ${
            isActive
              ? "bg-admin-surface font-semibold text-admin-text"
              : "text-admin-railText hover:bg-admin-railBorder hover:text-white"
          }`}
        >
          {iconNode}
          {!isCollapsed && <span className="truncate">{item.name}</span>}
        </Link>
      );
    }

    // Module có màn con: bấm để sổ ra / thu lại các màn con ngay dưới nó.
    const isOpen = openModuleIds.has(item.id);
    return (
      <div key={item.id} className="flex flex-col gap-0.5">
        <button
          type="button"
          onClick={() => toggleModule(item.id)}
          aria-expanded={isOpen}
          className={`flex h-9 items-center gap-2.5 rounded-admin px-2.5 text-left text-admin-base outline-none transition-colors duration-admin focus-visible:ring-2 focus-visible:ring-admin-focus ${
            isActive && !isOpen
              ? "bg-admin-surface font-semibold text-admin-text"
              : "text-admin-railText hover:bg-admin-railBorder hover:text-white"
          } ${isActive && isOpen ? "font-semibold text-white" : ""}`}
        >
          {iconNode}
          <span className="truncate">{item.name}</span>
          <ChevronDown
            aria-hidden="true"
            className={`ml-auto size-3.5 shrink-0 text-admin-railMuted transition-transform duration-200 ${isOpen ? "" : "-rotate-90"}`}
          />
        </button>

        {isOpen && (
          <div className="ml-4 flex flex-col gap-0.5 border-l border-admin-railBorder pb-1 pl-2">
            {renderModuleChildren(item.children)}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {/* =====================================================
       * DESKTOP / TABLET: thanh module tối, dính dưới thanh hệ thống (cao 40px) và trên footer (cao 28px).
       * Thu gọn được — chỉ còn icon; cột nội dung là flex-1 nên tự co giãn theo.
       * =================================================== */}
      <aside
        aria-label="Module"
        className={`sticky top-10 hidden h-[calc(100svh-4.25rem)] shrink-0 flex-col overflow-hidden bg-admin-railBg transition-[width] duration-300 ease-out md:flex ${
          isCollapsed ? "w-[52px]" : "w-[208px]"
        }`}
      >
        <div
          className={`flex h-11 shrink-0 items-center border-b border-admin-railBorder ${
            isCollapsed ? "justify-center" : "justify-between pl-3.5 pr-2"
          }`}
        >
          {!isCollapsed && (
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-admin bg-white text-admin-xs font-bold text-admin-text"
              >
                T
              </span>
              <span className="truncate whitespace-nowrap text-admin-base font-semibold text-white">Tây Hồ 127</span>
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
            title={isCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
            className="flex size-8 shrink-0 items-center justify-center rounded-admin text-admin-railMuted outline-none transition-colors duration-admin hover:bg-admin-railBorder hover:text-white focus-visible:ring-2 focus-visible:ring-admin-focus"
          >
            {isCollapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto overflow-x-hidden p-2" aria-label="Điều hướng quản trị">
          {isLoading && !isCollapsed && (
            <span className="px-2.5 text-admin-sm text-admin-railMuted">Đang tải menu...</span>
          )}
          {loadError && !isCollapsed && <span className="px-2.5 text-admin-sm text-red-300">{loadError}</span>}
          {menuItems.map((item) => renderModule(item))}
        </nav>

        <div
          className={`flex shrink-0 items-center gap-2 border-t border-admin-railBorder py-3 ${
            isCollapsed ? "justify-center px-0" : "px-3.5"
          }`}
        >
          <span
            aria-hidden="true"
            title={isCollapsed ? user?.name : undefined}
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-admin-railBorder text-admin-xs font-semibold text-white"
          >
            {user?.name?.trim().charAt(0).toUpperCase() ?? "?"}
          </span>
          {!isCollapsed && (
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-admin-sm font-medium text-white">{user?.name}</span>
              <span className="truncate text-admin-xs text-admin-railMuted">{user?.roles.join(", ")}</span>
            </span>
          )}
        </div>
      </aside>

      {/* =====================================================
       * MOBILE: drawer trượt từ trái, mở bằng nút hamburger ở thanh hệ thống
       * =================================================== */}
      {isOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-[260px]
          -translate-x-full overflow-y-auto bg-admin-surface shadow-xl
          transition-transform duration-300 ease-out
          md:hidden
          ${isOpen ? "translate-x-0" : ""}
        `}
      >
        <div className="px-5 py-6">
          <span className="text-admin-lg font-bold text-admin-text">Quản trị Tây Hồ 127</span>
        </div>

        {renderDrawerNav()}
      </aside>
    </>
  );
}
