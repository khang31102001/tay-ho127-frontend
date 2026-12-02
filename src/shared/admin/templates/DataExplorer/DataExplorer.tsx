"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CircleCheck, CircleAlert, GripVertical, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";

import { StatusPopup } from "@/shared/components/StatusPopup";

import { useNavigationRouter } from "@/providers/navigation-loading-provider";

import { useAdminPanelSlot } from "../AdminPanelSlot";
import { adminButtonClassName, adminMenuItemClassName } from "../formFieldClassName";

import type {
  DataExplorerColumn,
  DataExplorerDetail,
  DataExplorerLoadPage,
  DataExplorerMenuItem,
  DataExplorerPanelGroups,
  DataExplorerReorder,
  DataExplorerRowGroups,
} from "./data-explorer.types";
import { DataExplorerContextMenu } from "./DataExplorerContextMenu";
import { DataExplorerDetailPanel } from "./DataExplorerDetailPanel";
import { DataExplorerPanelContent } from "./DataExplorerPanelContent";
import { DataExplorerTable } from "./DataExplorerTable";
import { DataExplorerActionsMenu, DataExplorerToolbar } from "./DataExplorerToolbar";
import { exportRowsToCsv } from "./export-rows-csv";
import { useDataExplorer } from "./useDataExplorer";
import { useDataExplorerReorder } from "./useDataExplorerReorder";

export type {
  DataExplorerColumn,
  DataExplorerDetail,
  DataExplorerDetailTab,
  DataExplorerLoadPage,
  DataExplorerMenuItem,
  DataExplorerPanelGroups,
  DataExplorerRowGroups,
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
  /**
   * Nhóm dữ liệu để lọc theo nghiệp vụ, hiện ở panel bên trái của khung Admin (chỉ chế độ `rows`). Panel ẩn thì
   * chuyển thành ô chọn trên thanh tìm kiếm.
   */
  groups?: DataExplorerPanelGroups<T>;
  /**
   * Thao tác riêng của màn cho một bản ghi (vd. "Gán vai trò"). Hiện trong menu chuột phải của dòng và trong menu
   * "Thao tác ▾" (mờ cho tới khi chọn một dòng).
   */
  rowActions?: (row: T) => DataExplorerMenuItem[];
  /** Gom dòng trên lưới thành nhóm thu/mở được (chỉ chế độ `rows`, không dùng chung với `reorder`). */
  rowGroups?: DataExplorerRowGroups<T>;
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
  groups,
  rowGroups,
  rowActions,
}: DataExplorerProps<T>) {
  const canReorderMode = Boolean(reorder) && !loadPage;
  const ordering = useDataExplorerReorder({ rows, getRowId, reorder: canReorderMode ? reorder : undefined });

  // Nhóm dữ liệu (panel trái) lọc bản ghi trước khi tìm kiếm/sắp xếp; chỉ có ở chế độ `rows`.
  const [groupId, setGroupId] = useState("all");
  const groupsEnabled = Boolean(groups) && !loadPage;
  const rowsByGroup = useMemo(
    () => (groupsEnabled && groups && groupId !== "all" && rows ? rows.filter((row) => groups.belongsTo(row, groupId)) : rows),
    [groupsEnabled, groups, groupId, rows],
  );
  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = { all: rows?.length ?? 0 };
    if (groupsEnabled && groups && rows) {
      for (const option of groups.options) counts[option.id] = rows.filter((row) => groups.belongsTo(row, option.id)).length;
    }
    return counts;
  }, [groupsEnabled, groups, rows]);
  const rowGroupsEnabled = Boolean(rowGroups) && !loadPage && !canReorderMode;

  const explorer = useDataExplorer({
    columns,
    getRowId,
    rows: canReorderMode ? ordering.orderedRows : rowsByGroup,
    getSearchableText,
    loadPage,
    initialSearchTerm,
    showAllRows: canReorderMode || rowGroupsEnabled,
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

  const router = useNavigationRouter();

  // Panel "Nhóm dữ liệu" bên trái: màn có nhóm hoặc bộ lọc thì đưa vào đó; panel ẩn/ngoài khung Admin thì ở lại thanh trên bảng.
  const panel = useAdminPanelSlot(Boolean(groupsEnabled || filters));
  const inPanel = Boolean(panel.element) && !panel.isHidden;

  // Gom dòng thành nhóm thu/mở được.
  const sections = useMemo(() => {
    if (!rowGroups || !rowGroupsEnabled) return null;
    const order: string[] = [];
    const byKey = new Map<string, T[]>();
    for (const row of explorer.visibleRows) {
      const key = rowGroups.getKey(row);
      if (!byKey.has(key)) {
        byKey.set(key, []);
        order.push(key);
      }
      byKey.get(key)?.push(row);
    }
    return order.map((key) => ({ key, label: rowGroups.getLabel(key, byKey.get(key) ?? []), rows: byKey.get(key) ?? [] }));
  }, [rowGroups, rowGroupsEnabled, explorer.visibleRows]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const initializedGroups = useRef(false);

  useEffect(() => {
    if (initializedGroups.current || !sections || sections.length === 0) return;
    initializedGroups.current = true;
    const mode = rowGroups?.defaultOpen ?? "first";
    if (mode === "all") setExpandedGroups(new Set(sections.map((section) => section.key)));
    else if (mode === "first") setExpandedGroups(new Set([sections[0].key]));
  }, [sections, rowGroups?.defaultOpen]);

  const toggleGroup = useCallback((key: string) => {
    setExpandedGroups((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);
  function setAllGroups(open: boolean) {
    setExpandedGroups(open ? new Set((sections ?? []).map((section) => section.key)) : new Set());
  }

  // Menu chuột phải kiểu Windows: dòng → Sửa/Xóa; tiêu đề nhóm → mở/thu; vùng trống → Thêm mới/Làm mới/mở-thu tất cả.
  const [menu, setMenu] = useState<{ x: number; y: number; title?: string; items: DataExplorerMenuItem[] } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);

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

  /** Tên hiển thị của bản ghi (cột đầu tiên có giá trị chữ) — dùng cho "Sao chép tên" và tiêu đề menu. */
  function getRowLabel(row: T): string {
    for (const column of columns) {
      const value = (row as Record<string, unknown>)[column.key];
      if (typeof value === "string" && value.trim()) return value;
    }
    return String(getRowId(row));
  }

  function exportRows(rowsToExport: T[], suffix?: string) {
    exportRowsToCsv(columns, rowsToExport, title, suffix);
  }

  function refresh() {
    if (explorer.isServerMode) void explorer.reload();
    else onRetry?.();
  }
  const canRefresh = Boolean(onRetry) || explorer.isServerMode;

  function copyText(text: string) {
    void navigator.clipboard?.writeText(text).catch(() => {
      // Trình duyệt chặn clipboard: bỏ qua, không phải lỗi nghiệp vụ.
    });
  }

  function openDetailPanel() {
    document.getElementById("data-explorer-detail")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  /** Các mục theo dòng đang chọn: dùng chung cho menu chuột phải của dòng. */
  function buildRowItems(row: T): DataExplorerMenuItem[] {
    const items: DataExplorerMenuItem[] = [];
    if (detail) items.push({ id: "detail", label: "Mở chi tiết bên dưới", onSelect: openDetailPanel });
    if (editHref) items.push({ id: "edit", label: "Sửa", onSelect: () => router.push(editHref(row)) });

    const extra = rowActions?.(row) ?? [];
    if (extra.length > 0) items.push("separator", ...extra);

    items.push("separator", { id: "copy", label: `Sao chép "${getRowLabel(row)}"`, onSelect: () => copyText(getRowLabel(row)) });
    if (onDelete) items.push({ id: "delete", label: "Xóa", danger: true, onSelect: () => setPendingDeleteRow(row) });
    return items;
  }

  // Menu chuột phải kiểu Windows: dòng → thao tác của bản ghi; tiêu đề nhóm → mở/thu/xuất nhóm; vùng trống → Thêm mới, Làm mới, Xuất, mở/thu tất cả.
  function handleContextMenu(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    // Ô nhập/link giữ menu mặc định của trình duyệt (sao chép, dán, mở tab mới...).
    if (target.closest("a, input, textarea, select")) return;

    const rowElement = target.closest<HTMLElement>("tr[data-row-id]");
    const groupElement = target.closest<HTMLElement>("tr[data-group-key]");
    let items: DataExplorerMenuItem[] = [];
    let title: string | undefined;

    if (rowElement) {
      const row = explorer.visibleRows.find((candidate) => String(getRowId(candidate)) === rowElement.dataset.rowId);
      if (row) {
        setActiveRowId(getRowId(row));
        title = getRowLabel(row);
        items = buildRowItems(row);
      }
    } else if (groupElement && sections) {
      const key = groupElement.dataset.groupKey ?? "";
      const section = sections.find((candidate) => candidate.key === key);
      const isOpen = expandedGroups.has(key);
      title = typeof section?.label === "string" ? `Nhóm: ${section.label}` : undefined;
      items = [
        { id: "toggle", label: isOpen ? "Thu gọn nhóm này" : "Mở nhóm này", onSelect: () => toggleGroup(key) },
        { id: "open-all", label: "Mở tất cả nhóm", onSelect: () => setAllGroups(true) },
        { id: "close-all", label: "Thu gọn tất cả nhóm", onSelect: () => setAllGroups(false) },
        "separator",
        {
          id: "export-group",
          label: "Xuất nhóm này (CSV)",
          onSelect: () => exportRows(section?.rows ?? [], typeof section?.label === "string" ? section.label : key),
        },
      ];
    } else {
      if (createHref) items.push({ id: "create", label: createLabel, onSelect: () => router.push(createHref) });
      if (canRefresh) items.push({ id: "refresh", label: "Làm mới", onSelect: refresh });
      if (items.length > 0) items.push("separator");
      items.push({ id: "export", label: "Xuất danh sách (CSV)", onSelect: () => exportRows(explorer.visibleRows) });
      if (sections) {
        items.push(
          "separator",
          { id: "open-all", label: "Mở tất cả nhóm", onSelect: () => setAllGroups(true) },
          { id: "close-all", label: "Thu gọn tất cả nhóm", onSelect: () => setAllGroups(false) },
        );
      }
    }

    if (items.length === 0) return;
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY, title, items });
  }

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

        {/* "Thao tác ▾": gom xuất danh sách, các tiện ích của màn (nhập/xuất file...) và thao tác theo dòng đang chọn. */}
        <DataExplorerActionsMenu>
          {/* Màn đã có cách xuất riêng (utilities) thì không thêm mục CSV chung để khỏi trùng. */}
          {!utilities && (
            <button type="button" className={adminMenuItemClassName} onClick={() => exportRows(explorer.visibleRows)}>
              Xuất danh sách (CSV)
            </button>
          )}
          {utilities}
          {canRefresh && (
            <button type="button" className={adminMenuItemClassName} onClick={refresh}>
              Làm mới
            </button>
          )}
          {rowActions && (
            <>
              <div role="separator" className="my-1 h-px bg-admin-border" />
              {(activeRow ? rowActions(activeRow) : []).map((item) =>
                item === "separator" ? (
                  <div key="sep" role="separator" className="my-1 h-px bg-admin-border" />
                ) : (
                  <button key={item.id} type="button" disabled={item.disabled} onClick={item.onSelect} className={adminMenuItemClassName}>
                    {item.label}
                  </button>
                ),
              )}
              {!activeRow && (
                <button type="button" disabled className={adminMenuItemClassName}>
                  Chọn một dòng để dùng các thao tác riêng
                </button>
              )}
            </>
          )}
        </DataExplorerActionsMenu>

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

      {inPanel &&
        panel.element &&
        createPortal(
          <DataExplorerPanelContent<T>
            groups={groupsEnabled ? groups : undefined}
            selectedGroupId={groupId}
            onSelectGroup={(id) => {
              setGroupId(id);
              setActiveRowId(null);
            }}
            counts={groupCounts}
            filters={filters}
          />,
          panel.element,
        )}

      <DataExplorerToolbar
        searchTerm={explorer.searchTerm}
        searchPlaceholder={searchPlaceholder}
        onSearchChange={explorer.setSearchTerm}
        onSearchSubmit={explorer.submitSearch}
        groupSelector={
          groupsEnabled && groups && !inPanel ? (
            <select
              aria-label={groups.title}
              value={groupId}
              onChange={(event) => setGroupId(event.target.value)}
              className="h-admin-control min-w-[160px] rounded-admin border border-admin-border bg-admin-surface px-3 text-admin-base text-admin-text outline-none focus:border-admin-focus focus:ring-2 focus:ring-admin-focus/30"
            >
              <option value="all">{groups.title}: tất cả</option>
              {groups.options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : undefined
        }
        filters={inPanel ? undefined : filters}
        advancedFilters={advancedFilters}
        quickActions={toolbarActions}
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

      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- chuột phải chỉ là đường tắt; mọi thao tác đều còn có nút trên thanh lệnh */}
      <div className="mt-4" onContextMenu={handleContextMenu}>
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
          activeRowId={activeRow ? activeRowId : null}
          onRowClick={(row) => setActiveRowId((current) => (current === getRowId(row) ? null : getRowId(row)))}
          hasDetailPanel={Boolean(detail)}
          sections={
            sections
              ? { items: sections, isOpen: (key) => expandedGroups.has(key), onToggle: toggleGroup }
              : undefined
          }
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
          {sections && rowGroups && showTotal && (
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-admin-textSecondary">
              <span>
                Nhóm theo {rowGroups.title.toLowerCase()} · đã mở{" "}
                {sections.filter((section) => expandedGroups.has(section.key)).length}/{sections.length} nhóm
              </span>
              <button type="button" onClick={() => setAllGroups(true)} className="font-semibold text-admin-text hover:underline">
                Mở tất cả
              </button>
              <button type="button" onClick={() => setAllGroups(false)} className="font-semibold text-admin-text hover:underline">
                Thu gọn tất cả
              </button>
            </span>
          )}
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

      {menu && <DataExplorerContextMenu x={menu.x} y={menu.y} title={menu.title} items={menu.items} onClose={closeMenu} />}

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
