"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Plus, X } from "lucide-react";

import { cn } from "@/core/utils/cn";
import { normalizeText } from "@/core/utils/normalize-text";

/**
 * Ô nhập có dropdown gợi ý (combobox) cho Admin: gõ tự do, hoặc mở danh sách gợi ý để chọn. Gõ thì danh sách
 * lọc theo chữ (không phân biệt dấu). Cùng giao diện danh sách với AdminSelect: render qua portal ra `body`
 * (không bị cắt bởi overflow), tự lật lên trên khi thiếu chỗ, ↑/↓/Enter/Esc.
 *
 * Khác AdminSelect: giá trị là chữ người dùng gõ, gợi ý chỉ để điền nhanh — không bắt buộc chọn trong danh sách.
 */

export type AdminComboboxSuggestion = {
  /** Chữ điền vào ô khi chọn. */
  value: string;
  /** Cách hiện trong danh sách (vd. chip màu); mặc định = value. */
  label?: ReactNode;
  /** Chữ phụ để lọc (ngoài value). */
  keywords?: string;
};

type AdminComboboxProps = {
  value: string;
  /** Mỗi lần gõ / xóa. */
  onChange: (value: string) => void;
  suggestions: readonly AdminComboboxSuggestion[];
  /** Khi chọn một gợi ý (mặc định chỉ gọi onChange(value)). */
  onSelectSuggestion?: (suggestion: AdminComboboxSuggestion) => void;
  /** Có thì hiện nút × khi ô có chữ. */
  onClear?: () => void;
  /** Dòng cuối danh sách khi chữ gõ không trùng gợi ý nào (vd. `Dùng "…"`). Không truyền thì không hiện. */
  renderCustomOption?: (text: string) => ReactNode;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  /** Class của chính ô nhập (vd. adminFieldInputClassName). */
  className?: string;
  /** Class của khung ngoài (vd. margin). */
  wrapperClassName?: string;
};

const LIST_MAX_HEIGHT = 280;
const LIST_GAP = 4;

type ListItem = { kind: "suggestion"; suggestion: AdminComboboxSuggestion } | { kind: "custom"; text: string };

export function AdminCombobox({
  value,
  onChange,
  suggestions,
  onSelectSuggestion,
  onClear,
  renderCustomOption,
  placeholder,
  maxLength,
  disabled,
  id,
  "aria-label": ariaLabel,
  className,
  wrapperClassName,
}: AdminComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  // Chữ dùng để lọc: chỉ có khi người dùng đang gõ; mở bằng nút ▾ / bấm vào ô thì hiện đủ danh sách.
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [listStyle, setListStyle] = useState<CSSProperties>({});
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const trimmed = value.trim();

  const items = useMemo<ListItem[]>(() => {
    const normalizedQuery = normalizeText(query);
    const matched = suggestions
      .filter((suggestion) =>
        normalizedQuery ? normalizeText(`${suggestion.value} ${suggestion.keywords ?? ""}`).includes(normalizedQuery) : true,
      )
      .map((suggestion): ListItem => ({ kind: "suggestion", suggestion }));

    const isExisting = suggestions.some((suggestion) => suggestion.value === trimmed);
    return renderCustomOption && trimmed && !isExisting ? [...matched, { kind: "custom", text: trimmed }] : matched;
  }, [suggestions, query, trimmed, renderCustomOption]);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - LIST_GAP;
    const spaceAbove = rect.top - LIST_GAP;
    const openUpward = spaceBelow < Math.min(LIST_MAX_HEIGHT, 160) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(LIST_MAX_HEIGHT, (openUpward ? spaceAbove : spaceBelow) - 8));
    setListStyle({
      position: "fixed",
      left: rect.left,
      width: rect.width,
      maxHeight,
      ...(openUpward ? { bottom: window.innerHeight - rect.top + LIST_GAP } : { top: rect.bottom + LIST_GAP }),
    });
  }, []);

  const open = useCallback(
    (filter = "") => {
      if (disabled) return;
      updatePosition();
      setQuery(filter);
      setIsOpen(true);
    },
    [disabled, updatePosition],
  );

  const close = useCallback(() => {
    setIsOpen(false);
    setQuery("");
    setActiveIndex(-1);
  }, []);

  // Mục được tô sẵn: gợi ý đang trùng giá trị, nếu không thì mục đầu khi đang gõ.
  useEffect(() => {
    if (!isOpen) return;
    const selected = items.findIndex((item) => item.kind === "suggestion" && item.suggestion.value === trimmed);
    setActiveIndex(selected >= 0 ? selected : query ? 0 : -1);
  }, [isOpen, items, trimmed, query]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (anchorRef.current?.contains(target) || listRef.current?.contains(target)) return;
      close();
    };
    const handleScroll = (event: Event) => {
      if (listRef.current?.contains(event.target as Node)) return;
      updatePosition();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, close, updatePosition]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [isOpen, activeIndex]);

  function choose(index: number) {
    const item = items[index];
    if (!item) return;
    if (item.kind === "suggestion") {
      if (onSelectSuggestion) onSelectSuggestion(item.suggestion);
      else onChange(item.suggestion.value);
    }
    // "custom": chữ đã nằm trong ô — chỉ cần đóng danh sách.
    close();
    inputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (!isOpen) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        open();
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (items.length) setActiveIndex((index) => (index + 1) % items.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (items.length) setActiveIndex((index) => (index <= 0 ? items.length - 1 : index - 1));
        break;
      case "Enter":
        // Không để Enter gửi form khi danh sách đang mở.
        event.preventDefault();
        if (activeIndex >= 0) choose(activeIndex);
        else close();
        break;
      case "Escape":
        event.preventDefault();
        close();
        break;
      case "Tab":
        close();
        break;
    }
  }

  return (
    <div ref={anchorRef} className={cn("relative", wrapperClassName)}>
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={isOpen && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.value);
          open(event.target.value);
        }}
        onClick={() => !isOpen && open()}
        onKeyDown={handleKeyDown}
        className={cn(className, onClear && value ? "pr-16" : "pr-9")}
      />

      <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
        {onClear && value && !disabled && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Xóa"
            title="Xóa"
            onClick={() => {
              onClear();
              close();
              inputRef.current?.focus();
            }}
            className="flex size-7 items-center justify-center rounded-admin text-admin-muted hover:bg-admin-primary/10 hover:text-admin-danger"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          aria-label={isOpen ? "Đóng gợi ý" : "Mở gợi ý"}
          disabled={disabled}
          onClick={() => {
            if (isOpen) close();
            else open();
            inputRef.current?.focus();
          }}
          className="flex size-7 items-center justify-center rounded-admin text-admin-muted hover:bg-admin-primary/10 hover:text-admin-primary disabled:opacity-50"
        >
          <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
        </button>
      </div>

      {isOpen &&
        createPortal(
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            style={listStyle}
            onClick={(event) => event.stopPropagation()}
            // Giữ focus ở ô nhập khi bấm vào danh sách.
            onMouseDown={(event) => event.preventDefault()}
            className="z-[10000] overflow-y-auto rounded-admin border border-admin-border bg-admin-surface py-1 text-admin-base text-admin-text shadow-admin-dropdown"
          >
            {items.length === 0 && <li className="px-3 py-2 text-admin-sm text-admin-muted">Không có gợi ý phù hợp.</li>}

            {items.map((item, index) => {
              const isActive = index === activeIndex;
              const isSelected = item.kind === "suggestion" && item.suggestion.value === trimmed;

              return (
                <li
                  key={item.kind === "suggestion" ? `s-${item.suggestion.value}` : "custom"}
                  id={`${listId}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(index)}
                  className={cn(
                    "flex min-h-9 cursor-pointer items-center gap-2 px-3 py-1.5 leading-5",
                    isActive && "bg-admin-primaryLight",
                    item.kind === "custom" && "border-t border-admin-border text-admin-primary",
                  )}
                >
                  {item.kind === "suggestion" ? (
                    <span className="min-w-0 flex-1">{item.suggestion.label ?? item.suggestion.value}</span>
                  ) : (
                    <>
                      <Plus className="size-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 flex-1 break-words">{renderCustomOption?.(item.text)}</span>
                    </>
                  )}
                  {isSelected && <Check aria-hidden className="size-4 shrink-0 text-admin-primary" />}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}
