"use client";

import { useState } from "react";

type PositionInputProps = {
  /** Vị trí hiện tại, đếm từ 1. */
  position: number;
  total: number;
  label: string;
  onCommit: (position: number) => void;
  disabled?: boolean;
};

/**
 * Ô số thứ tự (1…total): gõ số rồi Enter / rời ô để chuyển dòng tới đúng vị trí đó — các dòng khác
 * tự dồn. Là cách sắp xếp thay cho kéo-thả khi dùng bàn phím. Giữ bản nháp cục bộ để gõ dở (vd. ô
 * trống) không làm nhảy danh sách.
 */
export function PositionInput({ position, total, label, onCommit, disabled }: PositionInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft === null) return;
    const value = Math.round(Number(draft));
    setDraft(null);
    if (draft.trim() === "" || !Number.isFinite(value)) return;
    const target = Math.min(Math.max(value, 1), total);
    if (target !== position) onCommit(target);
  }

  return (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={total}
      disabled={disabled}
      value={draft ?? position}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        } else if (event.key === "Escape") {
          setDraft(null);
        }
      }}
      onFocus={(event) => event.target.select()}
      aria-label={label}
      title="Số thứ tự — gõ số rồi Enter để chuyển vị trí"
      className="h-8 w-12 shrink-0 rounded-lg border border-brand-line px-1 text-center text-[13px] font-bold text-brand-greenDark outline-none transition [appearance:textfield] focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 disabled:bg-brand-cream/40 disabled:text-brand-muted [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
    />
  );
}
