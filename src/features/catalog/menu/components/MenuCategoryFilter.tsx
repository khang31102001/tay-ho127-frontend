"use client";

import type { MenuCategoryOption } from "../hooks/useMenuGrid";

interface MenuCategoryFilterProps {
  categories: MenuCategoryOption[];
  /** null = "Tất cả". */
  activeCategoryId: string | null;
  totalCount: number;
  onSelect: (id: string | null) => void;
}

/**
 * Bộ lọc danh mục của /thuc-don: hàng nút nằm ngay dưới ô tìm kiếm (mọi màn hình).
 * Mobile cuộn ngang; desktop tự xuống dòng. Điều hướng giữa các nhóm thực đơn là
 * việc của `MenuSectionNav` (cột trái), không phải bộ lọc này.
 */
export function MenuCategoryFilter({ categories, activeCategoryId, totalCount, onSelect }: MenuCategoryFilterProps) {
  const options: { id: string | null; name: string; count: number }[] = [
    { id: null, name: "Tất cả", count: totalCount },
    ...categories,
  ];

  return (
    <div role="group" aria-label="Lọc theo danh mục" className="-mx-4 mb-6 px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
        {options.map((option) => {
          const isActive = option.id === activeCategoryId;

          return (
            <li key={option.id ?? "all"} className="shrink-0">
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelect(option.id)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-bold transition active:scale-95 ${
                  isActive
                    ? "border-brand-red bg-brand-red text-white"
                    : "border-brand-red/50 bg-white text-brand-red hover:bg-brand-red/5"
                }`}
              >
                <span>{option.name}</span>
                <span className={`text-[12px] font-semibold ${isActive ? "text-white/80" : "text-brand-muted"}`}>
                  {option.count}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
