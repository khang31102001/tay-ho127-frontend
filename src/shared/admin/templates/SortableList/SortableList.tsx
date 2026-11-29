"use client";

import { useState, type DragEvent, type ReactNode } from "react";
import { GripVertical } from "lucide-react";

import { cn } from "@/core/utils/cn";

import { PositionInput } from "./PositionInput";

export type SortableListProps<T> = {
  items: readonly T[];
  getKey: (item: T) => string;
  /** Tên dòng cho nhãn trợ năng của ô số thứ tự ("Số thứ tự của …"). */
  getLabel: (item: T) => string;
  /**
   * Vị trí thật (đếm từ 0) của dòng trong toàn bộ danh sách. Mặc định = chỉ số trong `items`; truyền khi
   * `items` là danh sách đã lọc để ô STT vẫn hiện và chuyển theo vị trí thật.
   */
  getIndex?: (item: T, visibleIndex: number) => number;
  /** Tổng số dòng của toàn bộ danh sách (mặc định = items.length). */
  total?: number;
  /** Chuyển dòng từ vị trí `fromIndex` sang `toIndex` (đếm từ 0, theo toàn bộ danh sách). */
  onMove: (fromIndex: number, toIndex: number) => void;
  renderItem: (item: T, index: number) => ReactNode;
  /** Tắt kéo-thả (vd. đang lọc) — ô STT vẫn dùng được. */
  dragDisabled?: boolean;
  /** Khóa hẳn sắp xếp (vd. đang lưu). */
  disabled?: boolean;
  className?: string;
  itemClassName?: string;
};

/**
 * Danh sách sắp xếp bằng kéo-thả (HTML5, không thư viện) + ô số thứ tự cho bàn phím. Chỉ tay nắm mới bật
 * kéo để thao tác trong nội dung dòng (gõ giá, chọn chữ) không kéo nhầm cả dòng. Lồng được nhiều cấp
 * (danh sách con trong `renderItem`): mỗi danh sách chỉ nhận dòng kéo từ chính nó.
 *
 * Component không lưu gì — domain nhận `onMove`, tự giữ thứ tự nháp rồi gọi API reorder khi bấm lưu.
 */
export function SortableList<T>({
  items,
  getKey,
  getLabel,
  getIndex = (_item, visibleIndex) => visibleIndex,
  total = items.length,
  onMove,
  renderItem,
  dragDisabled = false,
  disabled = false,
  className,
  itemClassName,
}: SortableListProps<T>) {
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [armedIndex, setArmedIndex] = useState<number | null>(null);

  const canDrag = !dragDisabled && !disabled && total > 1;

  function reset() {
    setDraggingIndex(null);
    setDropIndex(null);
    setArmedIndex(null);
  }

  return (
    <ul className={cn("space-y-2", className)}>
      {items.map((item, visibleIndex) => {
        const index = getIndex(item, visibleIndex);
        const label = getLabel(item);

        return (
          <li
            key={getKey(item)}
            draggable={canDrag && armedIndex === index}
            onDragStart={(event: DragEvent) => {
              // Không để danh sách cha (khi lồng) bắt nhầm sự kiện kéo của danh sách con.
              event.stopPropagation();
              event.dataTransfer.effectAllowed = "move";
              setDraggingIndex(index);
            }}
            onDragOver={(event: DragEvent) => {
              if (draggingIndex === null) return;
              event.preventDefault();
              event.stopPropagation();
              event.dataTransfer.dropEffect = "move";
              setDropIndex(index);
            }}
            onDrop={(event: DragEvent) => {
              if (draggingIndex === null) return;
              event.preventDefault();
              event.stopPropagation();
              if (draggingIndex !== index) onMove(draggingIndex, index);
              reset();
            }}
            onDragEnd={(event: DragEvent) => {
              event.stopPropagation();
              reset();
            }}
            className={cn(
              "rounded-lg border border-brand-line bg-white px-2 py-2 transition",
              draggingIndex === index && "opacity-40",
              dropIndex === index && draggingIndex !== null && draggingIndex !== index && "border-brand-green ring-1 ring-brand-green",
              itemClassName,
            )}
          >
            <div className="flex items-start gap-2">
              {canDrag && (
                <span
                  onMouseDown={() => setArmedIndex(index)}
                  onMouseUp={() => setArmedIndex(null)}
                  className="mt-1.5 shrink-0 cursor-grab active:cursor-grabbing"
                  title="Kéo để đổi thứ tự"
                  aria-hidden="true"
                >
                  <GripVertical className="size-4 text-brand-muted" />
                </span>
              )}

              <PositionInput
                position={index + 1}
                total={total}
                label={`Số thứ tự của ${label}`}
                disabled={disabled}
                onCommit={(position) => onMove(index, position - 1)}
              />

              <div className="min-w-0 flex-1">{renderItem(item, index)}</div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
