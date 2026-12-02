"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const HIDDEN_STORAGE_KEY = "tayho-admin-panel-hidden";

type AdminPanelSlotContextType = {
  element: HTMLElement | null;
  setElement: (element: HTMLElement | null) => void;
  /** Có màn đang dùng panel (màn Explorer có nhóm dữ liệu hoặc bộ lọc). */
  isClaimed: boolean;
  claim: () => () => void;
  /** Người dùng đã ẩn panel bằng nút ở header. */
  isHidden: boolean;
  toggleHidden: () => void;
};

const AdminPanelSlotContext = createContext<AdminPanelSlotContextType | null>(null);

/**
 * Panel "Nhóm dữ liệu" bên trái của khung Admin: khung (shell) chỉ giữ chỗ, NỘI DUNG do màn Explorer đang mở đưa vào
 * (nhóm để lọc theo nghiệp vụ + các ô lọc). Màn không có gì để đưa vào thì không "claim" và panel tự ẩn.
 * Người dùng ẩn/hiện panel bằng nút ở header; lựa chọn được nhớ theo trình duyệt.
 */
export function AdminPanelSlotProvider({ children }: { children: ReactNode }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [claims, setClaims] = useState(0);
  const [isHidden, setIsHidden] = useState(false);

  // Đọc sau mount để không lệch hydration SSR.
  useEffect(() => {
    try {
      setIsHidden(localStorage.getItem(HIDDEN_STORAGE_KEY) === "1");
    } catch {
      // Storage bị chặn: giữ mặc định hiện.
    }
  }, []);

  const claim = useCallback(() => {
    setClaims((count) => count + 1);
    return () => setClaims((count) => Math.max(0, count - 1));
  }, []);

  const toggleHidden = useCallback(() => {
    setIsHidden((current) => {
      const next = !current;
      try {
        localStorage.setItem(HIDDEN_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Không lưu được thì chỉ mất ghi nhớ giữa các lần tải trang.
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ element, setElement, isClaimed: claims > 0, claim, isHidden, toggleHidden }),
    [element, claims, claim, isHidden, toggleHidden],
  );

  return <AdminPanelSlotContext.Provider value={value}>{children}</AdminPanelSlotContext.Provider>;
}

/** Dành cho khung Admin: trạng thái panel + hàm đặt phần tử nhận nội dung. */
export function useAdminPanelHost() {
  const context = useContext(AdminPanelSlotContext);
  if (!context) throw new Error("useAdminPanelHost phải được dùng bên trong AdminPanelSlotProvider");
  return context;
}

/**
 * Dành cho màn Explorer: phần tử nhận nội dung (null ngoài khung Admin) + panel đang hiện hay đã bị ẩn.
 * `enabled` = màn này có gì để đưa vào panel; true thì panel được hiện cho đến khi màn rời đi.
 */
export function useAdminPanelSlot(enabled: boolean) {
  const context = useContext(AdminPanelSlotContext);
  const claim = context?.claim;

  useEffect(() => {
    if (!enabled || !claim) return;
    return claim();
  }, [enabled, claim]);

  return {
    element: context?.element ?? null,
    isHidden: context?.isHidden ?? true,
    isAvailable: Boolean(context?.element),
  };
}
