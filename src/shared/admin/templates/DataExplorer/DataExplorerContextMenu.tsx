"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { DataExplorerMenuItem } from "./data-explorer.types";

type DataExplorerContextMenuProps = {
  /** Vị trí chuột (toạ độ viewport). */
  x: number;
  y: number;
  /** Dòng nhỏ đầu menu (vd. tên bản ghi đang chuột phải). */
  title?: string;
  items: DataExplorerMenuItem[];
  onClose: () => void;
};

/**
 * Menu chuột phải kiểu Windows cho lưới Explorer. Render qua portal ra body, tự lùi vào khi gần mép màn hình,
 * đóng bằng Esc / bấm ra ngoài / cuộn / đổi cỡ cửa sổ; dùng được mũi tên lên-xuống. Chuột phải chỉ là đường tắt:
 * mọi mục đều còn có nút tương ứng trên thanh lệnh.
 */
export function DataExplorerContextMenu({ x, y, title, items, onClose }: DataExplorerContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: x, top: y });

  // Đo kích thước thật rồi kẹp vào trong khung nhìn (trước khi trình duyệt vẽ để khỏi nhấp nháy).
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    setPosition({
      left: Math.max(4, Math.min(x, window.innerWidth - menu.offsetWidth - 4)),
      top: Math.max(4, Math.min(y, window.innerHeight - menu.offsetHeight - 4)),
    });
    menu.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }, [x, y]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", onClose);
    window.addEventListener("scroll", onClose, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("scroll", onClose, true);
    };
  }, [onClose]);

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const buttons = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
    if (buttons.length === 0) return;
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "ArrowDown" ? (index + 1) % buttons.length : (index - 1 + buttons.length) % buttons.length;
    buttons[next].focus();
  }

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={title ?? "Menu thao tác"}
      onKeyDown={handleMenuKeyDown}
      onContextMenu={(event) => event.preventDefault()}
      style={{ left: position.left, top: position.top }}
      className="fixed z-[10050] min-w-[220px] rounded-admin border border-admin-border bg-admin-surface p-1 text-admin-base text-admin-text shadow-admin-dropdown"
    >
      {title && <div className="max-w-[280px] truncate px-2.5 pb-1 pt-1.5 text-admin-xs text-admin-muted">{title}</div>}

      {items.map((item, index) =>
        item === "separator" ? (
          <div key={`separator-${index}`} role="separator" className="my-1 h-px bg-admin-border" />
        ) : (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              onClose();
              item.onSelect();
            }}
            className={`flex h-8 w-full items-center rounded px-2.5 text-left outline-none transition-colors duration-admin hover:bg-admin-subtle focus-visible:bg-admin-subtle disabled:cursor-not-allowed disabled:text-admin-muted disabled:hover:bg-transparent ${
              item.danger ? "text-admin-dangerText" : ""
            }`}
          >
            {item.label}
          </button>
        ),
      )}
    </div>,
    document.body,
  );
}
