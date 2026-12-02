"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";

const STORAGE_KEY = "tayho-admin-editor-tools-open";

type EditorToolsPanelProps = {
  children: ReactNode;
  title?: string;
};

/**
 * Panel công cụ bên phải màn Editor: mở khi cần (trạng thái, kế thừa dữ liệu từ bản ghi khác...), thu thành một thanh
 * dọc hẹp để form rộng ra. Nhớ lựa chọn mở/đóng theo trình duyệt. Nội dung do domain truyền vào — template chỉ lo khung.
 */
export function EditorToolsPanel({ children, title = "Công cụ" }: EditorToolsPanelProps) {
  const [isOpen, setIsOpen] = useState(true);

  // Đọc sau mount để không lệch hydration SSR.
  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "0") setIsOpen(false);
    } catch {
      // Storage bị chặn: giữ mặc định mở.
    }
  }, []);

  function toggle() {
    const next = !isOpen;
    setIsOpen(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Không lưu được thì chỉ mất ghi nhớ giữa các lần tải trang.
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={`Mở panel ${title.toLowerCase()}`}
        aria-expanded={false}
        className="sticky top-[5.5rem] flex w-10 shrink-0 flex-col items-center gap-2.5 self-start rounded-admin border border-admin-border bg-admin-surface py-3 text-admin-textSecondary outline-none transition-colors duration-admin hover:bg-admin-subtle hover:text-admin-text focus-visible:ring-2 focus-visible:ring-admin-focus"
      >
        <ChevronsLeft className="size-4" aria-hidden="true" />
        <span className="text-admin-xs font-semibold tracking-wide [writing-mode:vertical-rl]">{title}</span>
      </button>
    );
  }

  return (
    <aside
      aria-label={title}
      className="sticky top-[5.5rem] flex w-[280px] shrink-0 flex-col self-start overflow-hidden rounded-admin border border-admin-border bg-admin-surface"
    >
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-admin-border pl-3.5 pr-1.5">
        <span className="text-admin-base font-semibold text-admin-text">{title}</span>
        <button
          type="button"
          onClick={toggle}
          aria-label={`Thu gọn panel ${title.toLowerCase()}`}
          aria-expanded
          className="flex size-7 items-center justify-center rounded-admin text-admin-muted outline-none transition-colors duration-admin hover:bg-admin-subtle hover:text-admin-text focus-visible:ring-2 focus-visible:ring-admin-focus"
        >
          <ChevronsRight className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="divide-y divide-admin-border">{children}</div>
    </aside>
  );
}

/** Một nhóm trong panel công cụ: tiêu đề chữ hoa nhỏ + nội dung. */
export function EditorToolsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 px-3.5 py-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-admin-muted">{title}</h2>
      {children}
    </section>
  );
}
