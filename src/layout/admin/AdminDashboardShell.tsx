"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { useAdminSidebarMenu } from "@/features/navigation";
import { AdminPanelSlotProvider } from "@/shared/admin/templates/AdminPanelSlot";
import { NavigationOverlay } from "@/shared/components/loading/NavigationOverlay";
import { AdminGuard } from "./AdminGuard";
import { AdminGroupPanel } from "./AdminGroupPanel";
import { AdminHeader } from "./AdminHeader";
import { AdminPreferencesProvider, useAdminPreferences } from "./admin-preferences";
import { AdminSidebar } from "./AdminSidebar";
import { AdminSystemBar } from "./AdminSystemBar";
import { AdminSystemFooter } from "./AdminSystemFooter";

const SIDEBAR_COLLAPSED_STORAGE_KEY = "tayho-admin-sidebar-collapsed";

type AdminDashboardShellProps = {
  children: ReactNode;
};

/**
 * Khung làm việc Admin: thanh hệ thống (trên cùng) → [sidebar module | header module + (panel nhóm dữ liệu | nội dung)] → footer hệ thống.
 * Giữ state thu gọn sidebar (lưu localStorage) và mở/đóng của mobile drawer. Menu theo quyền được tải MỘT lần ở đây
 * (sau AdminGuard) rồi chia cho sidebar và header. Panel "Nhóm dữ liệu" do màn Explorer đang mở tự đưa nội dung vào
 * (AdminPanelSlot) — màn không có nhóm dữ liệu thì panel không hiện. Trang vẫn cuộn theo document như trước:
 * sidebar/panel/thanh hệ thống/footer dùng `sticky`, nên các màn cũ không phải đổi gì.
 */
export function AdminDashboardShell({ children }: AdminDashboardShellProps) {
  return (
    <AdminGuard>
      <AdminPreferencesProvider>
        <AdminPanelSlotProvider>
          <ShellLayout>{children}</ShellLayout>
        </AdminPanelSlotProvider>
      </AdminPreferencesProvider>
    </AdminGuard>
  );
}

function ShellLayout({ children }: { children: ReactNode }) {
  const { menuItems, isLoading, loadError } = useAdminSidebarMenu();
  const { scale, fontStack } = useAdminPreferences();

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Đọc sau mount (không đọc trong initial state) để tránh lệch hydration SSR.
  useEffect(() => {
    try {
      setIsSidebarCollapsed(localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "1");
    } catch {
      // Storage bị chặn: dùng mặc định mở rộng.
    }
  }, []);

  function handleToggleSidebar() {
    const next = !isSidebarCollapsed;
    setIsSidebarCollapsed(next);
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Không lưu được thì chỉ mất ghi nhớ giữa các lần tải trang.
    }
  }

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
          <AdminHeader menuItems={menuItems} />

          <div className="flex min-w-0 flex-1">
            <AdminGroupPanel />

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
