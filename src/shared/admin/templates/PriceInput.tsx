"use client";

import { useEffect, useLayoutEffect, useRef, useState, type InputHTMLAttributes } from "react";

import { cn } from "@/core/utils/cn";
import { caretAfterFormat, formatVndInput, formatVndNumber, parseVnd } from "@/core/utils/vnd-number";

type PriceInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue" | "onChange" | "inputMode"> & {
  /** Giá trị số (VND). undefined = ô trống. */
  value: number | undefined;
  onValueChange: (value: number | undefined) => void;
  /** Cho phép số âm (vd. chênh lệch giá của tùy chọn món). Mặc định không. */
  allowNegative?: boolean;
  /** Class của khung ngoài (ô nhập + ký hiệu ₫). `className` áp cho chính ô nhập. */
  wrapperClassName?: string;
};

/**
 * Ô nhập giá VND dùng chung trong Admin: gõ tới đâu định dạng tới đó ("15500" → "15.500"), dấu phẩy là
 * phần thập phân (tối đa 2 số lẻ, ví dụ "15.500,5"), hậu tố ₫. Giá trị trả ra luôn là `number` chính xác
 * để gửi Backend — không còn bị trình duyệt chặn số lẻ như `type="number"`.
 */
export function PriceInput({
  value,
  onValueChange,
  allowNegative = false,
  className,
  wrapperClassName,
  onBlur,
  ...inputProps
}: PriceInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(() => formatVndNumber(value));
  const pendingCaret = useRef<number | null>(null);

  // Giá trị đổi từ ngoài (tải xong dữ liệu, Hủy thay đổi…) mà khác chuỗi đang gõ → hiện lại theo giá trị mới.
  useEffect(() => {
    setText((current) => (parseVnd(current) === value ? current : formatVndNumber(value)));
  }, [value]);

  useLayoutEffect(() => {
    if (pendingCaret.current === null || !inputRef.current) return;
    inputRef.current.setSelectionRange(pendingCaret.current, pendingCaret.current);
    pendingCaret.current = null;
  }, [text]);

  return (
    <div className={cn("relative", wrapperClassName)}>
      <input
        {...inputProps}
        ref={inputRef}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        onChange={(event) => {
          const raw = event.target.value;
          const formatted = formatVndInput(raw, { allowNegative });
          pendingCaret.current = caretAfterFormat(raw, event.target.selectionStart ?? raw.length, formatted);
          setText(formatted);

          const parsed = parseVnd(formatted);
          onValueChange(parsed !== undefined && !allowNegative ? Math.abs(parsed) : parsed);
        }}
        onBlur={(event) => {
          // Rời ô: bỏ phần gõ dở ("15.500," → "15.500").
          setText(formatVndNumber(parseVnd(text)));
          onBlur?.(event);
        }}
        className={cn("pr-8 text-right tabular-nums", className)}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-bold text-brand-muted" aria-hidden="true">
        ₫
      </span>
    </div>
  );
}
