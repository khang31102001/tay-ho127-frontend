"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "tayho-admin-preferences";

/** Các mức cỡ chữ của vùng nội dung (hệ số phóng). Mức chuẩn là phần tử ở giữa. */
export const ADMIN_FONT_SCALES = [0.9, 1, 1.1] as const;

export const ADMIN_FONT_OPTIONS = {
  default: { label: "Mặc định", stack: null },
  system: { label: "Hệ thống", stack: 'system-ui, "Segoe UI", Roboto, Arial, sans-serif' },
  serif: { label: "Có chân", stack: 'Georgia, "Times New Roman", serif' },
} as const;

export type AdminFontKey = keyof typeof ADMIN_FONT_OPTIONS;

type StoredPreferences = { scale: number; font: AdminFontKey };

type AdminPreferencesContextType = {
  scale: number;
  fontKey: AdminFontKey;
  /** CSS font stack đang chọn, null = dùng font mặc định của hệ thống. */
  fontStack: string | null;
  canDecreaseScale: boolean;
  canIncreaseScale: boolean;
  stepScale: (direction: -1 | 0 | 1) => void;
  setFontKey: (key: AdminFontKey) => void;
  /** Thông báo ngắn ở footer hệ thống (vd. "Đã lưu bố cục"); tự mất sau vài giây. */
  message: string | null;
  notify: (text: string) => void;
};

const AdminPreferencesContext = createContext<AdminPreferencesContextType | null>(null);

const DEFAULT_SCALE_INDEX = 1;

function isFontKey(value: unknown): value is AdminFontKey {
  return typeof value === "string" && value in ADMIN_FONT_OPTIONS;
}

/**
 * Tùy chỉnh hiển thị theo trình duyệt (cỡ chữ, font) + thông báo ngắn của footer hệ thống.
 * Chỉ lưu localStorage (không gọi Backend); đọc sau mount để không lệch hydration.
 */
export function AdminPreferencesProvider({ children }: { children: ReactNode }) {
  const [scaleIndex, setScaleIndex] = useState(DEFAULT_SCALE_INDEX);
  const [fontKey, setFontKeyState] = useState<AdminFontKey>("default");
  const [message, setMessage] = useState<string | null>(null);
  const messageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const stored = JSON.parse(raw) as Partial<StoredPreferences>;
      const index = ADMIN_FONT_SCALES.findIndex((value) => value === stored.scale);
      if (index !== -1) setScaleIndex(index);
      if (isFontKey(stored.font)) setFontKeyState(stored.font);
    } catch {
      // Storage bị chặn hoặc dữ liệu hỏng: dùng mặc định.
    }
  }, []);

  useEffect(
    () => () => {
      if (messageTimer.current) clearTimeout(messageTimer.current);
    },
    [],
  );

  const notify = useCallback((text: string) => {
    setMessage(text);
    if (messageTimer.current) clearTimeout(messageTimer.current);
    messageTimer.current = setTimeout(() => setMessage(null), 4000);
  }, []);

  const persist = useCallback((nextScaleIndex: number, nextFont: AdminFontKey) => {
    try {
      const value: StoredPreferences = { scale: ADMIN_FONT_SCALES[nextScaleIndex], font: nextFont };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // Không lưu được thì chỉ mất ghi nhớ giữa các lần tải trang.
    }
  }, []);

  const stepScale = useCallback(
    (direction: -1 | 0 | 1) => {
      const next =
        direction === 0
          ? DEFAULT_SCALE_INDEX
          : Math.min(ADMIN_FONT_SCALES.length - 1, Math.max(0, scaleIndex + direction));
      setScaleIndex(next);
      persist(next, fontKey);
      notify("Đã lưu tùy chỉnh hiển thị.");
    },
    [scaleIndex, fontKey, persist, notify],
  );

  const setFontKey = useCallback(
    (key: AdminFontKey) => {
      setFontKeyState(key);
      persist(scaleIndex, key);
      notify("Đã lưu tùy chỉnh hiển thị.");
    },
    [scaleIndex, persist, notify],
  );

  const value = useMemo<AdminPreferencesContextType>(
    () => ({
      scale: ADMIN_FONT_SCALES[scaleIndex],
      fontKey,
      fontStack: ADMIN_FONT_OPTIONS[fontKey].stack,
      canDecreaseScale: scaleIndex > 0,
      canIncreaseScale: scaleIndex < ADMIN_FONT_SCALES.length - 1,
      stepScale,
      setFontKey,
      message,
      notify,
    }),
    [scaleIndex, fontKey, stepScale, setFontKey, message, notify],
  );

  return <AdminPreferencesContext.Provider value={value}>{children}</AdminPreferencesContext.Provider>;
}

export function useAdminPreferences() {
  const context = useContext(AdminPreferencesContext);
  if (!context) {
    throw new Error("useAdminPreferences phải được dùng bên trong AdminPreferencesProvider");
  }
  return context;
}
