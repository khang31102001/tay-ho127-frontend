"use client";

import { useId, useState } from "react";

import type { DataExplorerDetail } from "./data-explorer.types";

type DataExplorerDetailPanelProps<T> = {
  detail: DataExplorerDetail<T>;
  /** Dòng đang chọn ở bảng phía trên; null = chưa chọn. */
  row: T | null;
};

/**
 * Các bảng liên quan của dòng đang chọn, đặt ngay dưới bảng chính (mỗi tab là một bảng nhỏ) — xem chi tiết
 * mà không phải rời danh sách. Domain tự quyết tab nào và hiển thị gì; template chỉ lo khung và tab.
 */
export function DataExplorerDetailPanel<T>({ detail, row }: DataExplorerDetailPanelProps<T>) {
  const baseId = useId();
  const [activeTabId, setActiveTabId] = useState(detail.tabs[0]?.id ?? "");
  const activeTab = detail.tabs.find((tab) => tab.id === activeTabId) ?? detail.tabs[0];

  return (
    <section id="data-explorer-detail" aria-label="Chi tiết dòng đang chọn" className="border-b border-admin-border bg-admin-surface">
      <div className="flex items-center gap-1 border-b border-admin-border px-3">
        <div role="tablist" aria-label="Bảng liên quan" className="flex gap-1 overflow-x-auto overflow-y-hidden">
          {detail.tabs.map((tab) => {
            const isActive = tab.id === activeTab?.id;
            return (
              <button
                key={tab.id}
                id={`${baseId}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`${baseId}-panel`}
                onClick={() => setActiveTabId(tab.id)}
                className={`-mb-px whitespace-nowrap border-b-2 px-2.5 py-2.5 text-admin-sm font-medium outline-none transition-colors duration-admin focus-visible:ring-2 focus-visible:ring-admin-focus ${
                  isActive
                    ? "border-admin-primary text-admin-text"
                    : "border-transparent text-admin-textSecondary hover:text-admin-text"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {row && detail.getTitle && (
          <span className="ml-auto truncate pl-3 text-admin-xs text-admin-muted">{detail.getTitle(row)}</span>
        )}
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={activeTab ? `${baseId}-tab-${activeTab.id}` : undefined}
        className="max-h-[260px] overflow-auto text-admin-sm text-admin-text"
      >
        {row && activeTab ? (
          activeTab.render(row)
        ) : (
          <p className="px-4 py-6 text-center text-admin-textSecondary">
            Chọn một dòng ở bảng phía trên để xem chi tiết.
          </p>
        )}
      </div>
    </section>
  );
}
