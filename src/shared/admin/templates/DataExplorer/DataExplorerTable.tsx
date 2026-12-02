"use client";

import Link from "next/link";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, GripVertical, LoaderCircle, Pencil, RotateCw, Trash2 } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { PositionInput } from "../SortableList/PositionInput";

import type { DataExplorerColumn, DataExplorerColumnAlign, DataExplorerSort } from "./data-explorer.types";
import { DATA_EXPLORER_BATCH_SIZE } from "./useDataExplorer";

/** Phần tử bên trong dòng tự xử lý click (link, nút, ô nhập) thì không tính là "chọn dòng". */
const INTERACTIVE_SELECTOR = "a, button, input, select, textarea, label, [role=button]";

const ALIGN_CLASS: Record<DataExplorerColumnAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const SKELETON_ROW_COUNT = 6;

/** Bắt đầu tải thêm khi sentinel còn cách đáy vùng cuộn ~1 màn nhỏ — người dùng gần như không phải chờ. */
const SENTINEL_ROOT_MARGIN = "0px 0px 160px 0px";

type DataExplorerTableProps<T> = {
  columns: DataExplorerColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string | number;
  isInitialLoading: boolean;
  initialError: string | null;
  onRetryInitial: () => void;
  isLoadingMore: boolean;
  loadMoreError: string | null;
  onRetryLoadMore: () => void;
  hasMore: boolean;
  onLoadMore: () => void;
  emptyContent: ReactNode;
  sort: DataExplorerSort | null;
  isColumnSortable: (column: DataExplorerColumn<T>) => boolean;
  onToggleSort: (key: string) => void;
  isSelectable: boolean;
  selectedIds: Set<string | number>;
  isAllVisibleSelected: boolean;
  isSomeVisibleSelected: boolean;
  onToggleRow: (row: T) => void;
  onToggleVisible: () => void;
  editHref?: (row: T) => string;
  onRequestDelete?: (row: T) => void;
  /** Có prop này: cột "#" thành cột STT (tay nắm kéo + ô số thứ tự), dòng kéo-thả được. */
  reorder?: DataExplorerTableReorder;
  /** Master–detail: bấm dòng để chọn (dòng chọn có vạch bên trái). Bỏ trống = dòng không bấm chọn được. */
  activeRowId?: string | number | null;
  onRowClick?: (row: T) => void;
  /** Có khung chi tiết bên dưới nên bảng thấp hơn để cả hai cùng vừa màn hình. */
  hasDetailPanel?: boolean;
  /** Gom dòng thành nhóm thu/mở được (không dùng chung với `reorder`). */
  sections?: DataExplorerTableSections<T>;
};

export type DataExplorerTableSections<T> = {
  items: { key: string; label: ReactNode; rows: T[] }[];
  isOpen: (key: string) => boolean;
  onToggle: (key: string) => void;
};

export type DataExplorerTableReorder = {
  /** Đang cho kéo-thả (false khi đang tìm kiếm / sắp theo cột / domain khóa). */
  enabled: boolean;
  /** Gợi ý khi đang khóa. */
  disabledHint?: string;
  /** Chuyển dòng từ vị trí `fromIndex` sang `toIndex` (đếm từ 0). */
  onMove: (fromIndex: number, toIndex: number) => void;
};

/** Câu đọc cho trình đọc màn hình khi kéo bằng bàn phím / chuột. */
const DND_ACCESSIBILITY = {
  screenReaderInstructions: {
    draggable: "Nhấn Space để nhấc dòng, dùng phím mũi tên lên/xuống để di chuyển, Space để thả, Esc để hủy.",
  },
  announcements: {
    onDragStart: () => "Đã nhấc dòng.",
    onDragOver: () => "Đang di chuyển dòng.",
    onDragEnd: () => "Đã thả dòng, thứ tự mới đang được lưu.",
    onDragCancel: () => "Đã hủy kéo, giữ nguyên thứ tự.",
  },
};

/**
 * Bảng dữ liệu kiểu ERP: header nền xám chữ đậm (dính đầu khi cuộn), cột chọn + cột #, viền ngang mảnh,
 * hover nền xanh nhạt, dòng đã chọn có màu riêng, cột thao tác dính phải khi cuộn ngang.
 * Cuộn dọc bên trong khung; sentinel cuối bảng báo "cần tải thêm" qua IntersectionObserver.
 */
export function DataExplorerTable<T>({
  columns,
  rows,
  getRowId,
  isInitialLoading,
  initialError,
  onRetryInitial,
  isLoadingMore,
  loadMoreError,
  onRetryLoadMore,
  hasMore,
  onLoadMore,
  emptyContent,
  sort,
  isColumnSortable,
  onToggleSort,
  isSelectable,
  selectedIds,
  isAllVisibleSelected,
  isSomeVisibleSelected,
  onToggleRow,
  onToggleVisible,
  editHref,
  onRequestDelete,
  reorder,
  activeRowId = null,
  onRowClick,
  hasDetailPanel = false,
  sections,
}: DataExplorerTableProps<T>) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);

  const hasRowActions = Boolean(editHref || onRequestDelete);
  const rowIds: UniqueIdentifier[] = rows.map((row) => getRowId(row));
  // Kéo bằng chuột/cảm ứng chỉ bắt đầu khi di chuyển > 4px — bấm thử tay nắm không làm nhảy dòng.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!reorder || !over || active.id === over.id) return;
    const fromIndex = rowIds.indexOf(active.id);
    const toIndex = rowIds.indexOf(over.id);
    if (fromIndex !== -1 && toIndex !== -1) reorder.onMove(fromIndex, toIndex);
  }
  const columnCount = columns.length + 1 + (isSelectable ? 1 : 0) + (hasRowActions ? 1 : 0);
  const canObserve = hasMore && !isInitialLoading && !isLoadingMore && !loadMoreError && !initialError;

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = isSomeVisibleSelected;
  }, [isSomeVisibleSelected]);

  // Tạo lại observer mỗi khi số dòng đổi: observe() bắn ngay 1 lần, nên nếu sentinel vẫn còn trong khung
  // (trang vừa tải quá ngắn để lấp đầy) thì tự tải tiếp mà không cần người dùng cuộn.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!canObserve || !sentinel || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onLoadMore();
      },
      { root: scrollContainerRef.current, rootMargin: SENTINEL_ROOT_MARGIN },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [canObserve, onLoadMore, rows.length]);

  function renderBodyState(content: ReactNode) {
    return (
      <tr>
        <td colSpan={columnCount} className="px-4 py-12 text-center text-admin-textSecondary">
          {content}
        </td>
      </tr>
    );
  }

  function renderBody() {
    if (isInitialLoading) {
      return Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
        <tr key={`skeleton-${index}`} className="border-b border-admin-border" aria-hidden="true">
          {Array.from({ length: columnCount }, (_, cellIndex) => (
            <td key={cellIndex} className="h-admin-row px-3">
              <span className="block h-3.5 w-full max-w-[140px] animate-pulse rounded bg-admin-tableHeader" />
            </td>
          ))}
        </tr>
      ));
    }

    if (initialError) {
      return renderBodyState(
        <div role="alert" className="flex flex-col items-center gap-3">
          <span className="text-admin-dangerText">{initialError}</span>
          <RetryButton onClick={onRetryInitial} />
        </div>,
      );
    }

    if (rows.length === 0) return renderBodyState(emptyContent);

    const renderRow = (row: T, index: number): ReactNode => {
      const rowId = getRowId(row);
      const isSelected = selectedIds.has(rowId);
      const isActive = activeRowId !== null && activeRowId === rowId;
      const rowClassName = `group border-b border-admin-border transition-colors duration-admin hover:bg-admin-primaryLight ${
        isSelected || isActive
          ? "bg-admin-rowSelected shadow-[inset_3px_0_0_rgb(var(--admin-primary-rgb))]"
          : "bg-admin-surface"
      } ${onRowClick ? "cursor-pointer" : ""}`;
      const handleRowClick = onRowClick
        ? (event: React.MouseEvent<HTMLTableRowElement>) => {
            if ((event.target as HTMLElement).closest(INTERACTIVE_SELECTOR)) return;
            onRowClick(row);
          }
        : undefined;

      const renderCells = (indexCell: ReactNode) => (
        <>
          {isSelectable && (
            <td className="w-10 px-3">
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggleRow(row)}
                aria-label={`Chọn dòng ${index + 1}`}
                className="size-4 cursor-pointer accent-admin-primary"
              />
            </td>
          )}

          {indexCell}

          {columns.map((column) => (
            <td
              key={column.key}
              className={`h-admin-row px-3 py-2 ${ALIGN_CLASS[column.align ?? "left"]} ${column.className ?? ""}`}
            >
              {column.render ? column.render(row) : String((row as Record<string, unknown>)[column.key] ?? "")}
            </td>
          ))}

          {hasRowActions && (
            // Dính phải + nền kế thừa dòng: thao tác luôn thấy được khi bảng cuộn ngang.
            <td className="sticky right-0 bg-inherit px-3 py-2 text-right shadow-[inset_1px_0_0_rgb(var(--admin-border-rgb))]">
              {/* Chỉ hiện khi rê chuột / focus bàn phím (màn cảm ứng luôn hiện) để 170 dòng không có 340 icon tranh chú ý. */}
              <div className="flex justify-end gap-1 opacity-0 transition-opacity duration-admin focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                {editHref && (
                  <Link
                    href={editHref(row)}
                    aria-label="Sửa"
                    title="Sửa"
                    className="flex size-8 items-center justify-center rounded-admin text-admin-primary outline-none transition-colors duration-admin hover:bg-admin-primary/10 focus-visible:ring-2 focus-visible:ring-admin-focus/50"
                  >
                    <Pencil className="size-4" />
                  </Link>
                )}

                {onRequestDelete && (
                  <button
                    type="button"
                    aria-label="Xóa"
                    title="Xóa"
                    onClick={() => onRequestDelete(row)}
                    className="flex size-8 items-center justify-center rounded-admin text-admin-muted outline-none transition-colors duration-admin hover:bg-admin-danger/10 hover:text-admin-danger focus-visible:ring-2 focus-visible:ring-admin-focus/50"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            </td>
          )}
        </>
      );

      if (!reorder) {
        return (
          <tr
            key={rowId}
            data-row-id={String(rowId)}
            aria-selected={isSelectable ? isSelected : undefined}
            className={rowClassName}
            onClick={handleRowClick}
          >
            {renderCells(<td className="w-12 px-3 text-admin-textSecondary">{index + 1}</td>)}
          </tr>
        );
      }

      return (
        <SortableRow key={rowId} id={rowId} disabled={!reorder.enabled} className={rowClassName} ariaSelected={isSelectable ? isSelected : undefined} onClick={handleRowClick}>
          {(handle) =>
            renderCells(
              <td className="w-32 px-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    ref={handle.setActivatorNodeRef}
                    {...handle.attributes}
                    {...handle.listeners}
                    disabled={!reorder.enabled}
                    aria-label={`Kéo để đổi vị trí dòng ${index + 1}`}
                    title={reorder.enabled ? "Kéo để đổi thứ tự (bàn phím: Space rồi ↑/↓)" : reorder.disabledHint}
                    className="flex size-8 shrink-0 touch-none cursor-grab items-center justify-center rounded-admin text-admin-muted outline-none transition-colors duration-admin hover:bg-admin-primary/10 hover:text-admin-primary focus-visible:ring-2 focus-visible:ring-admin-focus/50 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <GripVertical className="size-4" aria-hidden="true" />
                  </button>
                  <PositionInput
                    position={index + 1}
                    total={rows.length}
                    label={`Số thứ tự dòng ${index + 1}`}
                    disabled={!reorder.enabled}
                    onCommit={(position) => reorder.onMove(index, position - 1)}
                  />
                </div>
              </td>,
            )
          }
        </SortableRow>
      );
    };

    function renderSections(): ReactNode {
      let counter = 0;
      return (sections?.items ?? []).flatMap((section) => {
        const isOpen = sections?.isOpen(section.key) ?? false;
        const header = (
          <tr key={`group-${section.key}`} data-group-key={section.key} className="border-b border-admin-border bg-admin-tableHeader">
            <td colSpan={columnCount} className="px-1.5">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => sections?.onToggle(section.key)}
                className="flex h-8 w-full items-center gap-2 rounded-admin px-1.5 text-left text-admin-base font-semibold text-admin-text outline-none transition-colors duration-admin hover:bg-admin-border/60 focus-visible:ring-2 focus-visible:ring-admin-focus"
              >
                <ChevronDown
                  aria-hidden="true"
                  className={`size-3.5 shrink-0 text-admin-textSecondary transition-transform duration-admin ${isOpen ? "" : "-rotate-90"}`}
                />
                <span className="truncate">{section.label}</span>
                <span className="font-normal text-admin-muted">· {section.rows.length}</span>
              </button>
            </td>
          </tr>
        );
        return isOpen ? [header, ...section.rows.map((row) => renderRow(row, counter++))] : [header];
      });
    }

    const body = sections ? renderSections() : rows.map(renderRow);

    return reorder ? (
      <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
        {body}
      </SortableContext>
    ) : (
      body
    );
  }

  const showFooterStatus =
    !isInitialLoading &&
    !initialError &&
    rows.length > 0 &&
    (hasMore || isLoadingMore || Boolean(loadMoreError) || rows.length > DATA_EXPLORER_BATCH_SIZE);

  const table = (
    <div
      ref={scrollContainerRef}
      className={`min-h-[200px] overflow-auto border-y border-admin-border bg-admin-surface ${
        hasDetailPanel ? "max-h-[calc(100svh-30rem)]" : "max-h-[calc(100svh-17rem)]"
      }`}
    >
      <table className="w-full min-w-[720px] border-collapse text-admin-base text-admin-text">
        <thead className="sticky top-0 z-10 bg-admin-tableHeader">
          <tr className="border-b border-admin-border">
            {isSelectable && (
              <th scope="col" className="w-10 px-3 py-3 text-left">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={isAllVisibleSelected}
                  onChange={onToggleVisible}
                  disabled={rows.length === 0}
                  aria-label="Chọn tất cả dòng đang hiển thị"
                  className="size-4 cursor-pointer accent-admin-primary"
                />
              </th>
            )}

            <th scope="col" className={`${reorder ? "w-32 px-2" : "w-12 px-3"} py-2 text-left font-medium text-admin-textSecondary`}>
              {reorder ? "STT" : "#"}
            </th>

            {columns.map((column) => (
              <HeaderCell
                key={column.key}
                column={column}
                isSortable={isColumnSortable(column)}
                sort={sort}
                onToggleSort={onToggleSort}
              />
            ))}

            {hasRowActions && (
              <th scope="col" className="sticky right-0 bg-admin-tableHeader px-3 py-2 text-right font-medium text-admin-textSecondary">
                Thao tác
              </th>
            )}
          </tr>
        </thead>

        <tbody>{renderBody()}</tbody>
      </table>

      {showFooterStatus && (
        <div className="flex min-h-12 items-center justify-center px-4 py-3 text-admin-sm text-admin-textSecondary">
          {isLoadingMore && (
            <span className="inline-flex items-center gap-2" role="status">
              <LoaderCircle className="size-4 animate-spin text-admin-primary" aria-hidden="true" />
              Đang tải thêm...
            </span>
          )}

          {loadMoreError && (
            <span role="alert" className="inline-flex flex-wrap items-center justify-center gap-3">
              <span className="text-admin-dangerText">{loadMoreError}</span>
              <RetryButton onClick={onRetryLoadMore} />
            </span>
          )}

          {/* Danh sách ngắn (1 lượt) không cần báo "hết" — chỉ báo khi người dùng đã cuộn tải thêm. */}
          {!hasMore && !isLoadingMore && !loadMoreError && rows.length > DATA_EXPLORER_BATCH_SIZE && (
            <span>Đã hiển thị toàn bộ dữ liệu.</span>
          )}
        </div>
      )}

      {/* Sentinel: lọt vào khung cuộn => tải thêm 10 dòng. */}
      <div ref={sentinelRef} aria-hidden="true" className="h-px" />
    </div>
  );

  if (!reorder) return table;

  // DndContext không vẽ DOM bảng — bọc ngoài khung cuộn (vùng thông báo cho trình đọc màn hình là <div>,
  // không được nằm trong <tbody>). Khung cuộn tự cuộn khi kéo gần mép trên/dưới.
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd} accessibility={DND_ACCESSIBILITY}>
      {table}
    </DndContext>
  );
}

type SortableHandle = {
  setActivatorNodeRef: (element: HTMLElement | null) => void;
  attributes: DraggableAttributes;
  listeners: DraggableSyntheticListeners;
};

/** Một dòng kéo được: chỉ dịch theo trục dọc; dòng đang kéo nổi lên trên với bóng đổ. */
function SortableRow({
  id,
  disabled,
  className,
  ariaSelected,
  onClick,
  children,
}: {
  id: UniqueIdentifier;
  disabled: boolean;
  className: string;
  ariaSelected?: boolean;
  onClick?: (event: React.MouseEvent<HTMLTableRowElement>) => void;
  children: (handle: SortableHandle) => ReactNode;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });

  return (
    <tr
      ref={setNodeRef}
      aria-selected={ariaSelected}
      onClick={onClick}
      style={{ transform: CSS.Translate.toString(transform ? { ...transform, x: 0 } : null), transition }}
      className={`${className} ${isDragging ? "relative z-20 !bg-admin-primaryLight shadow-lg" : ""}`}
    >
      {children({ setActivatorNodeRef, attributes, listeners })}
    </tr>
  );
}

function HeaderCell<T>({
  column,
  isSortable,
  sort,
  onToggleSort,
}: {
  column: DataExplorerColumn<T>;
  isSortable: boolean;
  sort: DataExplorerSort | null;
  onToggleSort: (key: string) => void;
}) {
  const alignClass = ALIGN_CLASS[column.align ?? "left"];
  const direction = sort?.key === column.key ? sort.direction : null;

  if (!isSortable) {
    return (
      <th scope="col" className={`whitespace-nowrap px-3 py-2 font-medium text-admin-textSecondary ${alignClass} ${column.className ?? ""}`}>
        {column.header}
      </th>
    );
  }

  const SortIcon = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ArrowUpDown;

  return (
    <th
      scope="col"
      aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
      className={`whitespace-nowrap px-3 py-2 font-medium text-admin-textSecondary ${alignClass} ${column.className ?? ""}`}
    >
      <button
        type="button"
        onClick={() => onToggleSort(column.key)}
        className={`inline-flex items-center gap-1 rounded-admin font-medium outline-none focus-visible:ring-2 focus-visible:ring-admin-focus/50 ${
          column.align === "right" ? "flex-row-reverse" : ""
        }`}
      >
        {column.header}
        <SortIcon
          className={`size-3.5 ${direction ? "text-admin-primary" : "text-admin-muted"}`}
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1.5 rounded-admin border border-admin-primary px-3 text-admin-sm font-semibold text-admin-primary transition-colors duration-admin hover:bg-admin-primaryLight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-focus/50"
    >
      <RotateCw className="size-3.5" aria-hidden="true" />
      Thử lại
    </button>
  );
}
