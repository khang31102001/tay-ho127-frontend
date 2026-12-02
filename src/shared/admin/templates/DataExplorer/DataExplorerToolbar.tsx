"use client";

import { ChevronDown, Filter, Search } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { adminButtonClassName, adminControlClassName } from "../formFieldClassName";

import { AdminSelect } from "../AdminSelect";
type DataExplorerToolbarProps = {
  searchTerm: string;
  searchPlaceholder: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  /** Ô chọn nhóm dữ liệu — chỉ khi panel Nhóm dữ liệu đang ẩn/không có. */
  groupSelector?: ReactNode;
  filters?: ReactNode;
  advancedFilters?: ReactNode;
  quickActions?: ReactNode;
};

/**
 * Thanh tìm kiếm/lọc của Explorer: [tìm kiếm + kính lúp] [bộ lọc] [Nâng cao] [hành động nhanh] [Tiện ích ▾]. Nút Thêm/Sửa/Xóa nằm ở thanh lệnh phía trên (DataExplorer).
 * Mỗi khối chỉ hiện khi module truyền vào — template không tự thêm chức năng nghiệp vụ.
 */
export function DataExplorerToolbar({
  searchTerm,
  searchPlaceholder,
  onSearchChange,
  onSearchSubmit,
  groupSelector,
  filters,
  advancedFilters,
  quickActions,
}: DataExplorerToolbarProps) {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const advancedPanelId = useId();

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <form
          role="search"
          className="flex w-full sm:w-[300px]"
          onSubmit={(event) => {
            event.preventDefault();
            onSearchSubmit();
          }}
        >
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className={`${adminControlClassName} relative min-w-0 flex-1 rounded-r-none focus:z-[1]`}
          />
          <button
            type="submit"
            aria-label="Tìm kiếm"
            className="-ml-px flex h-admin-control w-10 shrink-0 items-center justify-center rounded-r-admin border border-admin-border bg-admin-subtle text-admin-textSecondary outline-none transition-colors duration-admin hover:bg-admin-tableHeader focus-visible:ring-2 focus-visible:ring-admin-focus/50"
          >
            <Search className="size-4" aria-hidden="true" />
          </button>
        </form>

        {groupSelector}

        {filters}

        {advancedFilters && (
          <button
            type="button"
            aria-expanded={isAdvancedOpen}
            aria-controls={advancedPanelId}
            onClick={() => setIsAdvancedOpen((isOpen) => !isOpen)}
            className={`${adminButtonClassName.secondary} ${isAdvancedOpen ? "bg-admin-subtle" : ""}`}
          >
            Nâng cao
            <Filter className="size-4" aria-hidden="true" />
          </button>
        )}

        {quickActions}

      </div>

      {advancedFilters && (
        <div
          id={advancedPanelId}
          hidden={!isAdvancedOpen}
          className="mt-3 rounded-admin border border-admin-border bg-admin-subtle p-3"
        >
          {advancedFilters}
        </div>
      )}
    </div>
  );
}

/**
 * Menu thả xuống "Thao tác" trên thanh lệnh của Explorer (xuất danh sách, nhập file, thao tác theo dòng đang chọn...).
 * Nội dung luôn được mount (chỉ ẩn bằng `hidden`) vì các mục như Nhập file giữ state và dialog
 * (render qua portal) bên trong — unmount khi đóng menu sẽ làm mất dialog đang mở.
 */
export function DataExplorerActionsMenu({ label = "Thao tác", children }: { label?: string; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((open) => !open)}
        className={adminButtonClassName.secondary}
      >
        {label}
        <ChevronDown className="size-4" aria-hidden="true" />
      </button>

      <div
        id={menuId}
        hidden={!isOpen}
        // Bấm 1 mục là đóng menu (mục vẫn mount nên dialog của nó tiếp tục mở được).
        onClick={() => setIsOpen(false)}
        className="absolute left-0 z-20 mt-1 min-w-[200px] overflow-hidden rounded-admin border border-admin-border bg-admin-surface py-1 shadow-admin-dropdown"
      >
        {children}
      </div>
    </div>
  );
}

type DataExplorerFilterSelectProps<TValue extends string> = {
  value: TValue;
  onChange: (value: TValue) => void;
  options: readonly { value: TValue; label: string }[];
  /** Nhãn cho trình đọc màn hình (select không có label hiển thị). */
  ariaLabel: string;
};

/** Dropdown lọc trên toolbar Explorer (vd. "Tất cả trạng thái") — style chung cho mọi module. */
export function DataExplorerFilterSelect<TValue extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: DataExplorerFilterSelectProps<TValue>) {
  return (
    <AdminSelect
      value={value}
      aria-label={ariaLabel}
      onChange={(event) => onChange(event.target.value as TValue)}
      className={`${adminControlClassName} min-w-[160px] cursor-pointer text-admin-text`}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </AdminSelect>
  );
}
