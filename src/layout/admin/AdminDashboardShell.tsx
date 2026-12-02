"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { useAdminSidebarMenu } from "@/features/navigation";
import { AdminFilterSlotProvider } from "@/shared/admin/templates/AdminFilterSlot";
import { NavigationOverlay } from "@/shared/components/loading/NavigationOverlay";
import { AdminGuard } from "./AdminGuard";
import { AdminHeader } from "./AdminHeader";
import { AdminPreferencesProvider, useAdminPreferences } from "./admin-preferences";
import { containsActiveRoute } from "./admin-menu";
import { AdminSidebar } from "./AdminSidebar";
import { AdminSubNav } from "./AdminSubNav";
import { AdminSystemBar } from "./AdminSystemBar";
import { AdminSystemFooter } from "./AdminSystemFooter";

const SIDEBAR_COLLAPSED_STORAGE_KEY = "tayho-admin-sidebar-collapsed";
const SUBNAV_HIDDEN_STORAGE_KEY = "tayho-admin-subnav-hidden";

type AdminDashboardShellProps = {
  children: ReactNode;
};

function readFlag(key: string) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // Không lưu được thì chỉ mất ghi nhớ giữa các lần tải trang.
  }
}

/**
 * Khung làm việc Admin: thanh hệ thống (trên cùng) → [sidebar module | header module + (panel nhóm dữ liệu | nội dung)] → footer hệ thống.
 * Giữ state thu gọn sidebar / ẩn panel nhóm dữ liệu (lưu localStorage) và mở/đóng của mobile drawer. Menu theo quyền được
 * tải MỘT lần ở đây (sau AdminGuard) rồi chia cho sidebar, header, panel. Trang vẫn cuộn theo document như trước:
 * sidebar/panel/thanh hệ thống/footer dùng `sticky`, nên các màn cũ không phải đổi gì.
 */
export function AdminDashboardShell({ children }: AdminDashboardShellProps) {
  return (
    <AdminGuard>
      <AdminPreferencesProvider>
        <AdminFilterSlotProvider>
          <ShellLayout>{children}</ShellLayout>
        </AdminFilterSlotProvider>
      </AdminPreferencesProvider>
    </AdminGuard>
  );
}

function ShellLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { menuItems, isLoading, loadError } = useAdminSidebarMenu();
  const { scale, fontStack } = useAdminPreferences();

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isSubNavHidden, setIsSubNavHidden] = useState(false);

  // Đọc sau mount (không đọc trong initial state) để tránh lệch hydration SSR.
  useEffect(() => {
    setIsSidebarCollapsed(readFlag(SIDEBAR_COLLAPSED_STORAGE_KEY));
    setIsSubNavHidden(readFlag(SUBNAV_HIDDEN_STORAGE_KEY));
  }, []);

  function handleToggleSidebar() {
    const next = !isSidebarCollapsed;
    setIsSidebarCollapsed(next);
    writeFlag(SIDEBAR_COLLAPSED_STORAGE_KEY, next);
  }

  function handleToggleSubNav() {
    const next = !isSubNavHidden;
    setIsSubNavHidden(next);
    writeFlag(SUBNAV_HIDDEN_STORAGE_KEY, next);
  }

  // Module đang mở = mục cấp 1 chứa route hiện tại; chỉ module CÓ màn con mới có panel "Nhóm dữ liệu".
  const activeModule = menuItems.find((item) => containsActiveRoute(item, pathname)) ?? null;
  const hasSubNav = Boolean(activeModule && activeModule.children.length > 0);

  // Cỡ chữ/font do người dùng chọn chỉ áp lên vùng nội dung (zoom), không làm hỏng chiều cao khung.
  const contentStyle: CSSProperties & Record<string, string | number | undefined> = {
    zoom: scale === 1 ? undefined : scale,
    ...(fontStack ? { "--font-sans": fontStack } : null),
  };

  return (
    <div className="flex min-h-svh flex-col bg-admin-bg">
      <AdminSystemBar onMenuClick={() => setIsMobileNavOpen(true)} />

      <div className="flex min-w-0 flex-1">
        <AdminSidebar
          menuItems={menuItems}
          isLoading={isLoading}
          loadError={loadError}
          isOpen={isMobileNavOpen}
          onClose={() => setIsMobileNavOpen(false)}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
        />

        {/* min-w-0: cột nội dung được phép co lại, bảng rộng không đẩy trang ra horizontal scroll. */}
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminHeader
            menuItems={menuItems}
            hasSubNav={hasSubNav}
            isSubNavOpen={!isSubNavHidden}
            onToggleSubNav={handleToggleSubNav}
          />

          <div className="flex min-w-0 flex-1">
            {hasSubNav && activeModule && !isSubNavHidden && (
              <AdminSubNav module={activeModule} onClose={handleToggleSubNav} />
            )}

            <main className="relative min-w-0 flex-1 px-5 py-5 md:px-6">
              <div style={contentStyle}>{children}</div>
              <NavigationOverlay />
            </main>
          </div>
        </div>
      </div>

      <AdminSystemFooter />
    </div>
  );
}
