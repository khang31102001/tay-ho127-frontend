"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type AdminFilterSlotContextType = {
  element: HTMLElement | null;
  setElement: (element: HTMLElement | null) => void;
};

const AdminFilterSlotContext = createContext<AdminFilterSlotContextType | null>(null);

/**
 * "Ô cắm" để màn Explorer đưa bộ lọc của mình vào mục "Lọc" của panel Nhóm dữ liệu bên trái (nằm ở khung Admin),
 * thay vì để chúng chiếm thanh trên bảng. Khung Admin bọc Provider này và đặt `AdminFilterSlotTarget` trong panel;
 * Explorer chỉ cần đọc `useAdminFilterSlot().element` — null (panel ẩn / ngoài khung Admin) thì tự giữ bộ lọc ở thanh trên.
 */
export function AdminFilterSlotProvider({ children }: { children: ReactNode }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const value = useMemo(() => ({ element, setElement }), [element]);
  return <AdminFilterSlotContext.Provider value={value}>{children}</AdminFilterSlotContext.Provider>;
}

/** Phần tử nhận bộ lọc (nằm trong panel Nhóm dữ liệu). Rỗng thì tự ẩn nhờ `empty:hidden`. */
export function AdminFilterSlotTarget({ className }: { className?: string }) {
  const context = useContext(AdminFilterSlotContext);
  return <div ref={context?.setElement} className={className} />;
}

/** Phần tử đang nhận bộ lọc, hoặc null nếu không có panel nào để nhận. */
export function useAdminFilterSlotElement(): HTMLElement | null {
  return useContext(AdminFilterSlotContext)?.element ?? null;
}
