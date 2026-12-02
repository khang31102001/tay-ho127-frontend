import type { ReactNode } from "react";

const headClassName = "bg-admin-tableHeader px-3 py-2 text-left text-admin-xs font-medium text-admin-textSecondary";
const cellClassName = "border-t border-admin-border px-3 py-2";

type DetailTableProps = {
  columns: string[];
  rows: ReactNode[][];
  /** Hiện khi không có dòng nào. */
  emptyText?: string;
};

/**
 * Bảng nhỏ dùng trong các tab liên quan dưới lưới Explorer (DataExplorer `detail`): chỉ đọc, gọn, đồng nhất giữa các màn.
 */
export function DetailTable({ columns, rows, emptyText = "Chưa có dữ liệu." }: DetailTableProps) {
  if (rows.length === 0) {
    return <p className="px-4 py-6 text-center text-admin-textSecondary">{emptyText}</p>;
  }

  return (
    <table className="w-full min-w-[420px] border-collapse">
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} className={headClassName}>
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((cells, rowIndex) => (
          <tr key={rowIndex}>
            {cells.map((cell, cellIndex) => (
              <td key={cellIndex} className={cellClassName}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Trạng thái tải/lỗi của một tab liên quan; trả null khi đã có dữ liệu để tab tự vẽ bảng. */
export function DetailStatus({ isLoading, error }: { isLoading: boolean; error: string | null }) {
  if (isLoading) {
    return (
      <p role="status" className="px-4 py-6 text-center text-admin-textSecondary">
        Đang tải...
      </p>
    );
  }
  if (error) {
    return (
      <p role="alert" className="px-4 py-6 text-center text-admin-dangerText">
        {error}
      </p>
    );
  }
  return null;
}
