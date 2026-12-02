"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CircleCheck, CircleAlert, GripVertical, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";

import { StatusPopup } from "@/shared/components/StatusPopup";

import { useAdminFilterSlotElement } from "../AdminFilterSlot";
import { adminButtonClassName } from "../formFieldClassName";

import type {
  DataExplorerColumn,
  DataExplorerDetail,
  DataExplorerLoadPage,
  DataExplorerReorder,
} from "./data-explorer.types";
import { DataExplorerDetailPanel } from "./DataExplorerDetailPanel";
import { DataExplorerTable } from "./DataExplorerTable";
import { DataExplorerToolbar } from "./DataExplorerToolbar";
import { useDataExplorer } from "./useDataExplorer";
import { useDataExplorerReorder } from "./useDataExplorerReorder";

export type {
  DataExplorerColumn,
  DataExplorerDetail,
  DataExplorerDetailTab,
  DataExplorerLoadPage,
  DataExplorerPage,
  DataExplorerPageQuery,
  DataExplorerReorder,
} from "./data-explorer.types";
export { DataExplorerFilterSelect } from "./DataExplorerToolbar";

export type DataExplorerProps<T> = {
  title: string;
  columns: DataExplorerColumn<T>[];
  getRowId: (row: T) => string | number;
  /**
   * Chế độ client (mặc định): toàn bộ dữ liệu đã tải sẵn; template tìm kiếm bỏ dấu, sắp xếp cột và hiển thị dần
   * 10 dòng khi cuộn. Dùng cho danh mục cấu hình, dữ liệu dạng cây, màn có Import/Export cần đủ dữ liệu.
   */
  rows?: T[];
  /** Domain tự quyết định phần nào của bản ghi có thể tìm kiếm được (chế độ client). */
  getSearchableText?: (row: T) => string;
  /**
   * Chế độ server: infinite scroll 10 bản ghi/request, tìm kiếm do Backend xử lý (`search` của PagedRequest).
   * Bọc bằng useCallback theo bộ lọc — đổi bộ lọc = đổi identity = tải lại từ trang 1.
   */
  loadPage?: DataExplorerLoadPage<T>;
  /** Chế độ client: đang tải dữ liệu lần đầu. */
  isLoading?: boolean;
  /** Chế độ client: lỗi tải dữ liệu (hiện kèm nút "Thử lại"). */
  loadError?: string | null;
  /** Chế độ client: tải lại khi bấm "Thử lại" — không truyền thì tải lại trang. */
  onRetry?: () => void;
  searchPlaceholder?: string;
  createHref?: string;
  createLabel?: string;
  editHref?: (row: T) => string;
  onDelete?: (row: T) => Promise<void> | void;
  /** Nội dung cảnh báo riêng của từng dòng trong popup xác nhận xóa (vd. số bản ghi liên kết bị ảnh hưởng). Lỗi/không trả = dùng câu mặc định. */
  getDeleteDescription?: (row: T) => Promise<ReactNode | undefined> | ReactNode | undefined;
  /** Nội dung khi không có dữ liệu (chưa tìm kiếm). */
  emptyState?: ReactNode;
  /** Dropdown lọc nhanh trên toolbar (nên dùng DataExplorerFilterSelect). */
  filters?: ReactNode;
  /** Bộ lọc chi tiết — hiện nút "Nâng cao" mở/đóng khung này. */
  advancedFilters?: ReactNode;
  /** Hành động nhanh đặt cạnh bộ lọc (nút riêng của module). */
  toolbarActions?: ReactNode;
  /** Các mục của menu "Tiện ích" (vd. Xuất/Nhập file với appearance="menu-item"). */
  utilities?: ReactNode;
  /** Hành động hàng loạt trên các dòng đã chọn — có prop này mới hiện cột checkbox. */
  bulkActions?: (selectedRows: T[], clearSelection: () => void) => ReactNode;
  /** Đơn vị ở chân bảng: "Tổng: 81 {totalLabel}". */
  totalLabel?: string;
  /** Từ khóa tìm kiếm ban đầu, dùng cho deep-link từ màn khác. */
  initialSearchTerm?: string;
  /**
   * Kéo-thả sắp xếp ngay trên bảng (chỉ chế độ `rows`): cột STT có tay nắm + ô số gõ được, thả là tự lưu,
   * có Hoàn tác. Tự khóa khi đang tìm kiếm hoặc sắp theo cột (thứ tự trên màn khi đó không phải thứ tự thật).
   */
  reorder?: DataExplorerReorder<T>;
  /**
   * Master–detail: bấm một dòng thì các bảng liên quan của dòng đó hiện ngay dưới bảng chính (tab), không rời danh sách.
   * Không truyền = màn danh sách như cũ.
   */
  detail?: DataExplorerDetail<T>;
  /**
   * Nhóm nút trên thanh lệnh dành cho dòng đang chọn (vd. đơn hàng: Xác nhận, Hủy...). Đổi theo dòng đang chọn;
   * chưa chọn dòng thì thanh lệnh hiện gợi ý. `reload` tải lại danh sách sau khi thao tác xong.
   */
  rowCommands?: (row: T, helpers: { reload: () => Promise<void> }) => ReactNode;
};

/**
 * Template dùng chung cho mọi màn hình danh sách (Explore) trong Admin Portal, giao diện ERP/POS.
 * Domain truyền config qua props — không chứa business logic của riêng domain nào.
 */
export function DataExplorer<T>({
  title,
  columns,
  getRowId,
  rows,
  getSearchableText,
  loadPage,
  isLoading = false,
  loadError = null,
  onRetry,
  searchPlaceholder = "Tìm kiếm...",
  createHref,
  createLabel = "Thêm mới",
  editHref,
  onDelete,
  getDeleteDescription,
  emptyState,
  filters,
  advancedFilters,
  toolbarActions,
  utilities,
  bulkActions,
  totalLabel = "bản ghi",
  initialSearchTerm,
  reorder,
  detail,
  rowCommands,
}: DataExplorerProps<T>) {
  const canReorderMode = Boolean(reorder) && !loadPage;
  const ordering = useDataExplorerReorder({ rows, getRowId, reorder: canReorderMode ? reorder : undefined });

  const explorer = useDataExplorer({
    columns,
    getRowId,
    rows: canReorderMode ? ordering.orderedRows : rows,
    getSearchableText,
    loadPage,
    initialSearchTerm,
    showAllRows: canReorderMode,
  });

  const reorderBlockedReason = !canReorderMode
    ? undefined
    : explorer.appliedSearch
      ? "Xóa ô tìm kiếm để kéo-thả sắp xếp."
      : explorer.sort
        ? "Bỏ sắp xếp theo cột (bấm tiêu đề cột tới khi hết mũi tên) để kéo-thả."
        : reorder?.disabledReason;

  const [activeRowId, setActiveRowId] = useState<string | number | null>(null);
  // Dòng đang chọn có thể biến mất khỏi danh sách (đổi bộ lọc, tìm kiếm...) — khi đó coi như chưa chọn.
  const activeRow = activeRowId !== null ? (explorer.visibleRows.find((row) => getRowId(row) === activeRowId) ?? null) : null;
  const filterSlot = useAdminFilterSlotElement();
  const filtersInPanel = Boolean(filters && filterSlot);

  const [pendingDeleteRow, setPendingDeleteRow] = useState<T | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteDescription, setDeleteDescription] = useState<ReactNode>(null);

  useEffect(() => {
    setDeleteDescription(null);
    if (!pendingDeleteRow || !getDeleteDescription) return;

    let isCurrent = true;
    Promise.resolve(getDeleteDescription(pendingDeleteRow))
      .then((description) => {
        if (isCurrent) setDeleteDescription(description ?? null);
      })
      .catch(() => {
        // Không lấy được cảnh báo riêng thì vẫn cho xác nhận với câu mặc định.
      });
    return () => {
      isCurrent = false;
    };
  }, [pendingDeleteRow, getDeleteDescription]);

  const isInitialLoading = explorer.isServerMode ? explorer.isInitialLoading : isLoading;
  const initialError = explorer.isServerMode ? explorer.initialError : isLoading ? null : loadError;
  const hasSearch = explorer.appliedSearch.length > 0;
  const showTotal = !isInitialLoading && !initialError;

  function retryInitial() {
    if (explorer.isServerMode) explorer.retry();
    else if (onRetry) onRetry();
    else window.location.reload();
  }

  function closeDeletePopup() {
    setPendingDeleteRow(null);
    setDeleteError(null);
  }

  async function confirmDelete(row: T) {
    await onDelete?.(row);
    // Chế độ client: module tự tải lại `rows`; chế độ server: template nắm dữ liệu nên tự tải lại từ đầu.
    if (explorer.isServerMode) await explorer.reload();
  }

  return (
    <div>
      {/* Thanh lệnh: tên màn + Thêm/Sửa/Xóa (Sửa/Xóa tác động lên dòng đang chọn) + nhóm nút theo dòng đang chọn. */}
      <div
        role="toolbar"
        aria-label={`Thao tác ${title}`}
        className="mb-3 flex flex-wrap items-center gap-1.5 rounded-admin border border-admin-border bg-admin-surface px-3 py-2"
      >
        <h1 className="mr-2 border-r border-admin-border pr-4 text-admin-lg font-semibold text-admin-text">{title}</h1>

        {createHref && (
          <Link href={createHref} className={adminButtonClassName.primary}>
            <Plus className="size-4" aria-hidden="true" />
            {createLabel}
          </Link>
        )}

        {editHref &&
          (activeRow ? (
            <Link href={editHref(activeRow)} className={adminButtonClassName.secondary}>
              <Pencil className="size-3.5" aria-hidden="true" />
              Sửa
            </Link>
          ) : (
            <button type="button" disabled className={adminButtonClassName.secondary}>
              <Pencil className="size-3.5" aria-hidden="true" />
              Sửa
            </button>
          ))}

        {onDelete && (
          <button
            type="button"
            disabled={!activeRow}
            onClick={() => activeRow && setPendingDeleteRow(activeRow)}
            className={adminButtonClassName.secondary}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Xóa
          </button>
        )}

        {rowCommands && (
          <>
            <span aria-hidden="true" className="mx-1 h-5 w-px bg-admin-border" />
            <div className="inline-flex min-h-8 items-center gap-0.5 rounded-admin bg-admin-subtle p-0.5">
              {activeRow ? (
                rowCommands(activeRow, { reload: explorer.reload })
              ) : (
                <span className="px-2 text-admin-sm text-admin-muted">Chọn một dòng để hiện thao tác phù hợp</span>
              )}
            </div>
          </>
        )}
      </div>

      {filtersInPanel &&
        filterSlot &&
        createPortal(
          <div className="flex flex-col gap-2 [&_select]:w-full [&_select]:min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-admin-muted">Lọc</span>
            {filters}
          </div>,
          filterSlot,
        )}

      <DataExplorerToolbar
        searchTerm={explorer.searchTerm}
        searchPlaceholder={searchPlaceholder}
        onSearchChange={explorer.setSearchTerm}
        onSearchSubmit={explorer.submitSearch}
        filters={filtersInPanel ? undefined : filters}
        advancedFilters={advancedFilters}
        quickActions={toolbarActions}
        utilities={utilities}
      />

      {bulkActions && explorer.selectedRows.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-admin border border-admin-primaryBorder bg-admin-primaryLight px-3 py-2 text-admin-sm text-admin-text">
          <span className="font-semibold">Đã chọn {explorer.selectedRows.length}</span>
          {bulkActions(explorer.selectedRows, explorer.clearSelection)}
          <button
            type="button"
            onClick={explorer.clearSelection}
            className="ml-auto font-semibold text-admin-primary hover:underline"
          >
            Bỏ chọn
          </button>
        </div>
      )}

      <div className="mt-4">
        <DataExplorerTable<T>
          columns={columns}
          rows={explorer.visibleRows}
          getRowId={getRowId}
          isInitialLoading={isInitialLoading}
          initialError={initialError}
          onRetryInitial={retryInitial}
          isLoadingMore={explorer.isLoadingMore}
          loadMoreError={explorer.loadMoreError}
          onRetryLoadMore={explorer.retry}
          hasMore={explorer.hasMore}
          onLoadMore={explorer.loadMore}
          emptyContent={hasSearch ? "Không tìm thấy kết quả phù hợp." : emptyState ?? "Không có dữ liệu."}
          sort={explorer.sort}
          isColumnSortable={explorer.isColumnSortable}
          onToggleSort={explorer.toggleSort}
          isSelectable={Boolean(bulkActions)}
          selectedIds={explorer.selectedIds}
          isAllVisibleSelected={explorer.isAllVisibleSelected}
          isSomeVisibleSelected={explorer.isSomeVisibleSelected}
          onToggleRow={explorer.toggleRowSelection}
          onToggleVisible={explorer.toggleVisibleSelection}
          editHref={editHref}
          onRequestDelete={onDelete ? setPendingDeleteRow : undefined}
          activeRowId={activeRow ? activeRowId : null}
          onRowClick={(row) => setActiveRowId((current) => (current === getRowId(row) ? null : getRowId(row)))}
          hasDetailPanel={Boolean(detail)}
          reorder={
            canReorderMode
              ? { enabled: !reorderBlockedReason, disabledHint: reorderBlockedReason, onMove: ordering.move }
              : undefined
          }
        />
      </div>

      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-admin-border px-3 py-3 text-admin-lg text-admin-text">
        <div className="min-w-0 text-admin-sm" aria-live="polite">
          {canReorderMode && showTotal && <ReorderStatusLine ordering={ordering} blockedReason={reorderBlockedReason} />}
        </div>

        {showTotal && (
          <span aria-live="polite">
            {/* Server không trả tổng (vd. lọc thêm phía client) thì báo số đã tải thay vì đoán tổng. */}
            {explorer.totalItems === null
              ? `Đã tải: ${explorer.visibleRows.length.toLocaleString("vi-VN")} ${totalLabel}`
              : `Tổng: ${explorer.totalItems.toLocaleString("vi-VN")} ${totalLabel}`}
          </span>
        )}
      </div>

      {detail && <DataExplorerDetailPanel<T> detail={detail} row={activeRow} />}

      <StatusPopup
        open={pendingDeleteRow !== null}
        status={deleteError ? "error" : "warning"}
        title={deleteError ? "Không thể xóa." : "Xác nhận xóa?"}
        description={deleteError ?? deleteDescription ?? "Hành động này không thể hoàn tác."}
        onOpenChange={(open) => {
          if (!open) {
            closeDeletePopup();
          }
        }}
        actions={
          deleteError
            ? [{ id: "close", label: "Đóng", variant: "secondary" }]
            : [
                { id: "cancel", label: "Hủy", variant: "secondary" },
                {
                  id: "confirm",
                  label: "Xóa",
                  variant: "danger",
                  onClick: () => {
                    if (pendingDeleteRow) {
                      return confirmDelete(pendingDeleteRow);
                    }
                  },
                },
              ]
        }
        onActionError={(error) => {
          setDeleteError(error instanceof Error ? error.message : "Vui lòng thử lại.");
        }}
      />
    </div>
  );
}

/** Dòng trạng thái kéo-thả ở chân bảng: gợi ý cách dùng / đang lưu / đã lưu + Hoàn tác / lỗi + Thử lại. */
function ReorderStatusLine({
  ordering,
  blockedReason,
}: {
  ordering: ReturnType<typeof useDataExplorerReorder<unknown>>;
  blockedReason?: string;
}) {
  const { status } = ordering;
  const linkClassName = "font-semibold text-admin-primary hover:underline";

  if (status.kind === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 text-admin-textSecondary">
        <LoaderCircle className="size-4 animate-spin text-admin-primary" aria-hidden="true" />
        Đang lưu thứ tự...
      </span>
    );
  }

  if (status.kind === "saved") {
    return (
      <span className="inline-flex flex-wrap items-center gap-2 text-admin-successText">
        <CircleCheck className="size-4" aria-hidden="true" />
        Đã lưu thứ tự.
        <button type="button" onClick={ordering.undo} className={linkClassName}>
          Hoàn tác
        </button>
      </span>
    );
  }

  if (status.kind === "error") {
    return (
      <span role="alert" className="inline-flex flex-wrap items-center gap-2 text-admin-dangerText">
        <CircleAlert className="size-4" aria-hidden="true" />
        Không lưu được thứ tự ({status.message}) — đã trả về thứ tự cũ.
        <button type="button" onClick={ordering.retry} className={linkClassName}>
          Thử lại
        </button>
        <button type="button" onClick={ordering.dismiss} className="text-admin-textSecondary hover:underline">
          Đóng
        </button>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-admin-textSecondary">
      <GripVertical className="size-4" aria-hidden="true" />
      {blockedReason ?? "Kéo tay nắm hoặc gõ số ở cột STT để đổi thứ tự — tự lưu."}
    </span>
  );
}
