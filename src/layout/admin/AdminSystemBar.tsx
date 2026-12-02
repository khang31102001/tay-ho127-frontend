"use client";

import { useNavigationRouter } from "@/providers/navigation-loading-provider";
import { LogOut, Menu, Search } from "lucide-react";

import { useAdminAuth } from "@/features/admin-auth";

import {
  ADMIN_FONT_OPTIONS,
  type AdminFontKey,
  useAdminPreferences,
} from "./admin-preferences";

type AdminSystemBarProps = {
  /** Mở drawer menu trên mobile. */
  onMenuClick?: () => void;
};

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION;
const APP_ENV = process.env.NEXT_PUBLIC_APP_ENV;

const segmentButtonClassName =
  "h-6 min-w-7 rounded px-1.5 text-admin-sm font-semibold text-admin-textSecondary outline-none transition-colors duration-admin hover:bg-admin-border focus-visible:ring-2 focus-visible:ring-admin-focus disabled:cursor-not-allowed disabled:opacity-40";

const selectClassName =
  "h-7 rounded-admin border border-admin-border bg-admin-surface px-2 text-admin-xs font-medium text-admin-textSecondary outline-none transition-colors duration-admin focus-visible:ring-2 focus-visible:ring-admin-focus";

/**
 * Thanh hệ thống trên cùng, dùng chung cho mọi màn Admin: tùy chỉnh hiển thị (cỡ chữ, font), ngôn ngữ,
 * đăng xuất nhanh, version, tài khoản. Ô tìm nhanh màn hình để sẵn chỗ (chưa hoạt động) cho lần mở rộng sau.
 * Không chứa gì riêng của nghiệp vụ — phần đó nằm ở header module và thanh lệnh của từng màn.
 */
export function AdminSystemBar({ onMenuClick }: AdminSystemBarProps) {
  const router = useNavigationRouter();
  const { user, logout } = useAdminAuth();
  const { scale, fontKey, canDecreaseScale, canIncreaseScale, stepScale, setFontKey } = useAdminPreferences();

  async function handleLogout() {
    await logout();
    router.replace("/admin/login");
  }

  return (
    <header
      role="banner"
      className="sticky top-0 z-40 flex h-10 shrink-0 items-center gap-2.5 border-b border-admin-border bg-admin-surface px-3"
    >
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Mở menu quản trị"
        className="flex size-8 items-center justify-center rounded-admin text-admin-text outline-none transition-colors duration-admin hover:bg-admin-subtle focus-visible:ring-2 focus-visible:ring-admin-focus md:hidden"
      >
        <Menu className="size-5" />
      </button>

      <div
        role="group"
        aria-label="Cỡ chữ"
        className="hidden items-center gap-0.5 rounded-admin bg-admin-subtle p-0.5 sm:flex"
      >
        <button
          type="button"
          onClick={() => stepScale(-1)}
          disabled={!canDecreaseScale}
          aria-label="Giảm cỡ chữ"
          className={segmentButtonClassName}
        >
          A−
        </button>
        <button
          type="button"
          onClick={() => stepScale(0)}
          aria-label="Cỡ chữ chuẩn"
          aria-pressed={scale === 1}
          className={`${segmentButtonClassName} ${scale === 1 ? "bg-admin-surface shadow-[0_0_0_1px_rgb(var(--admin-border-rgb))]" : ""}`}
        >
          A
        </button>
        <button
          type="button"
          onClick={() => stepScale(1)}
          disabled={!canIncreaseScale}
          aria-label="Tăng cỡ chữ"
          className={segmentButtonClassName}
        >
          A+
        </button>
      </div>

      <select
        value={fontKey}
        onChange={(event) => setFontKey(event.target.value as AdminFontKey)}
        aria-label="Font chữ"
        className={`${selectClassName} hidden sm:block`}
      >
        {(Object.keys(ADMIN_FONT_OPTIONS) as AdminFontKey[]).map((key) => (
          <option key={key} value={key}>
            {ADMIN_FONT_OPTIONS[key].label}
          </option>
        ))}
      </select>

      <span aria-hidden="true" className="hidden h-4 w-px bg-admin-border sm:block" />

      {/* Admin hiện chỉ có tiếng Việt; EN để sẵn chỗ, khóa lại cho tới khi có bản dịch. */}
      <select aria-label="Ngôn ngữ" defaultValue="vi" className={`${selectClassName} hidden sm:block`}>
        <option value="vi">VI · Tiếng Việt</option>
        <option value="en" disabled>
          EN · English (sắp có)
        </option>
      </select>

      <span aria-hidden="true" className="hidden h-4 w-px bg-admin-border sm:block" />

      <button
        type="button"
        onClick={handleLogout}
        className="flex h-7 items-center gap-1.5 rounded-admin px-2 text-admin-xs font-medium text-admin-dangerText outline-none transition-colors duration-admin hover:bg-admin-danger/10 focus-visible:ring-2 focus-visible:ring-admin-focus"
      >
        <LogOut className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Đăng xuất nhanh</span>
        <span className="sm:hidden">Đăng xuất</span>
      </button>

      {/* Chỗ dành sẵn cho tìm nhanh màn hình (Ctrl K). Chưa hoạt động nên khóa và ghi rõ. */}
      <div
        aria-disabled="true"
        title="Tìm nhanh màn hình — sẽ có ở bản sau"
        className="mx-auto hidden h-7 w-[340px] max-w-[34%] items-center gap-2 rounded-admin border border-dashed border-admin-muted px-2.5 text-admin-xs text-admin-muted lg:flex"
      >
        <Search className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">Tìm nhanh màn hình…</span>
        <span className="ml-auto shrink-0 rounded-full bg-admin-subtle px-1.5 py-px text-[10px] font-medium">
          Sắp có · Ctrl K
        </span>
      </div>

      <div className="ml-auto flex items-center gap-2.5 lg:ml-0">
        {APP_VERSION && (
          <span className="hidden rounded-full bg-admin-subtle px-2 py-0.5 text-admin-xs font-medium text-admin-text sm:inline">
            v{APP_VERSION}
            {APP_ENV && <span className="ml-1.5 font-normal text-admin-muted">{APP_ENV}</span>}
          </span>
        )}
        <span aria-hidden="true" className="hidden h-4 w-px bg-admin-border sm:block" />
        <span className="flex items-center gap-1.5 text-admin-xs font-medium text-admin-text">
          <span
            aria-hidden="true"
            className="flex size-6 items-center justify-center rounded-full bg-admin-textSecondary text-[10px] font-semibold text-white"
          >
            {user?.name?.trim().charAt(0).toUpperCase() ?? "?"}
          </span>
          <span className="max-w-[140px] truncate">{user?.name}</span>
        </span>
      </div>
    </header>
  );
}
