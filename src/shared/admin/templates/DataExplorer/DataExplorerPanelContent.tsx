"use client";

import type { ReactNode } from "react";

import type { DataExplorerPanelGroups } from "./data-explorer.types";

type DataExplorerPanelContentProps<T> = {
  groups?: DataExplorerPanelGroups<T>;
  /** Id nhóm đang chọn; "all" = tất cả. */
  selectedGroupId: string;
  onSelectGroup: (groupId: string) => void;
  /** Số bản ghi của từng nhóm (key = id nhóm, "all" = tổng). */
  counts: Record<string, number>;
  filters?: ReactNode;
};

/**
 * Nội dung panel "Nhóm dữ liệu" của một màn Explorer: danh sách nhóm để lọc theo nghiệp vụ (có số đếm) và, ở đáy,
 * các ô lọc của màn đó. Chỉ là bộ lọc — không điều hướng sang màn khác.
 */
export function DataExplorerPanelContent<T>({
  groups,
  selectedGroupId,
  onSelectGroup,
  counts,
  filters,
}: DataExplorerPanelContentProps<T>) {
  const entries: { id: string; label: string; indent?: number }[] = groups ? [{ id: "all", label: "Tất cả" }, ...groups.options] : [];

  return (
    <div className="flex min-h-full flex-col">
      {groups && (
        <nav aria-label={groups.title} className="flex flex-col gap-0.5 px-1.5 pb-3">
          <span className="px-2 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wider text-admin-muted">
            {groups.title}
          </span>

          {entries.map((entry) => {
            const isSelected = entry.id === selectedGroupId;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectGroup(entry.id)}
                style={entry.indent ? { paddingLeft: 10 + entry.indent * 14 } : undefined}
                className={`flex h-8 items-center gap-2 rounded-admin px-2.5 text-left text-admin-base outline-none transition-colors duration-admin focus-visible:ring-2 focus-visible:ring-admin-focus ${
                  isSelected
                    ? "bg-admin-subtle font-semibold text-admin-text"
                    : "text-admin-textSecondary hover:bg-admin-primaryLight hover:text-admin-text"
                }`}
              >
                <span className="truncate">{entry.label}</span>
                <span className="ml-auto shrink-0 text-admin-xs font-normal tabular-nums text-admin-muted">
                  {counts[entry.id] ?? 0}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {filters && (
        <div className="mt-auto flex flex-col gap-2 border-t border-admin-border px-3 py-3 [&_select]:w-full [&_select]:min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-admin-muted">Lọc</span>
          {filters}
        </div>
      )}
    </div>
  );
}
