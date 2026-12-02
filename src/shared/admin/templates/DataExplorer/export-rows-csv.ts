import type { DataExplorerColumn } from "./data-explorer.types";

type CellValue = string | number | boolean | null | undefined;

function isPrimitive(value: unknown): value is string | number | boolean {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

/** Giá trị xuất của một ô: `exportValue` của cột → `sortValue` → `row[key]` nếu là giá trị nguyên thủy; cột chỉ có JSX thì để trống. */
function cellValue<T>(column: DataExplorerColumn<T>, row: T): CellValue {
  if (column.exportValue) return column.exportValue(row);
  if (column.sortValue) return column.sortValue(row);
  const raw = (row as Record<string, unknown>)[column.key];
  return isPrimitive(raw) ? raw : "";
}

function escapeCsv(value: CellValue): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Tải về một file CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt) gồm các dòng đang có trên màn, theo đúng các cột
 * đang hiển thị. Chạy hoàn toàn ở trình duyệt từ dữ liệu đã tải — không gọi thêm API.
 */
export function exportRowsToCsv<T>(columns: DataExplorerColumn<T>[], rows: T[], title: string, suffix?: string): void {
  const header = columns.map((column) => escapeCsv(column.header)).join(",");
  const lines = rows.map((row) => columns.map((column) => escapeCsv(cellValue(column, row))).join(","));
  const blob = new Blob(["﻿" + [header, ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });

  const date = new Date().toISOString().slice(0, 10);
  const name = [slugify(title), suffix ? slugify(suffix) : null, date].filter(Boolean).join("-");

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
