"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { moveItem } from "@/shared/admin/templates/SortableList/move-item";

import type { DataExplorerReorder } from "./data-explorer.types";

type RowId = string | number;

export type ReorderStatus =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; undoIds: RowId[] }
  | { kind: "error"; message: string; retryIds: RowId[] };

/** Thông báo "Đã lưu" tự ẩn sau chừng này (kèm nút Hoàn tác). */
const SAVED_STATUS_MS = 6000;

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Không lưu được thứ tự.";
}

/**
 * Thứ tự "lạc quan" cho kéo-thả trên DataExplorer: đổi thứ tự trên màn ngay khi thả, lưu nền theo hàng đợi
 * (lượt sau chờ lượt trước để Backend nhận đúng thứ tự cuối), lỗi thì trả về thứ tự trước đó.
 * Khi domain tải lại `rows` (identity đổi) thì bỏ thứ tự tạm, tin dữ liệu mới.
 */
export function useDataExplorerReorder<T>({
  rows,
  getRowId,
  reorder,
}: {
  rows: T[] | undefined;
  getRowId: (row: T) => RowId;
  reorder: DataExplorerReorder<T> | undefined;
}) {
  const [orderIds, setOrderIds] = useState<RowId[] | null>(null);
  const [status, setStatus] = useState<ReorderStatus>({ kind: "idle" });
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    setOrderIds(null);
  }, [rows]);

  useEffect(() => {
    if (status.kind !== "saved") return;
    const timer = setTimeout(() => setStatus({ kind: "idle" }), SAVED_STATUS_MS);
    return () => clearTimeout(timer);
  }, [status]);

  const orderedRows = useMemo(() => {
    if (!rows || !orderIds) return rows;
    const byId = new Map(rows.map((row) => [getRowId(row), row]));
    const ordered = orderIds.map((id) => byId.get(id)).filter((row): row is T => row !== undefined);
    const placed = new Set(orderIds);
    // Dòng mới xuất hiện sau khi sắp (hiếm) nối cuối thay vì biến mất.
    return [...ordered, ...rows.filter((row) => !placed.has(getRowId(row)))];
  }, [rows, orderIds, getRowId]);

  function rowsFor(ids: RowId[]): T[] {
    const byId = new Map((rows ?? []).map((row) => [getRowId(row), row]));
    return ids.map((id) => byId.get(id)).filter((row): row is T => row !== undefined);
  }

  function save(nextIds: RowId[], previousIds: RowId[], allowUndo: boolean) {
    if (!reorder) return;
    setOrderIds(nextIds);
    setStatus({ kind: "saving" });

    queueRef.current = queueRef.current.then(async () => {
      try {
        await reorder.onReorder(rowsFor(nextIds));
        setStatus(allowUndo ? { kind: "saved", undoIds: previousIds } : { kind: "idle" });
      } catch (error) {
        setOrderIds(previousIds);
        setStatus({ kind: "error", message: errorMessage(error), retryIds: nextIds });
      }
    });
  }

  const currentIds = (orderedRows ?? []).map((row) => getRowId(row));

  /** Chuyển dòng ở vị trí `fromIndex` sang `toIndex` (đếm từ 0 trên toàn danh sách) rồi tự lưu. */
  function move(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;
    save(moveItem(currentIds, fromIndex, toIndex), currentIds, true);
  }

  function undo() {
    if (status.kind === "saved") save(status.undoIds, currentIds, false);
  }

  function retry() {
    if (status.kind === "error") save(status.retryIds, currentIds, true);
  }

  function dismiss() {
    setStatus({ kind: "idle" });
  }

  return { orderedRows, status, move, undo, retry, dismiss };
}
