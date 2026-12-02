import type { ReactNode } from "react";

export type DataExplorerColumnAlign = "left" | "center" | "right";

export type DataExplorerColumn<T> = {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  /** Class áp cho cả ô header và ô dữ liệu (vd. độ rộng). */
  className?: string;
  /** Số tiền/số lượng căn phải để dễ so sánh theo hàng đơn vị. */
  align?: DataExplorerColumnAlign;
  /**
   * Giá trị dùng để sắp xếp (chế độ `rows`). Không truyền thì dùng `row[key]` nếu là chuỗi/số/boolean;
   * cột không có giá trị nguyên thủy (ảnh, nút...) tự không sắp xếp được.
   */
  sortValue?: (row: T) => string | number | boolean | null | undefined;
  /** `false` để tắt sắp xếp cột dù có giá trị. */
  sortable?: boolean;
  /** Giá trị của cột khi "Xuất danh sách (CSV)" (cột hiển thị bằng JSX/ngày/trạng thái nên cho chữ dễ đọc). Không truyền thì dùng `sortValue` hoặc `row[key]`. */
  exportValue?: (row: T) => string | number | boolean | null | undefined;
};

export type DataExplorerSortDirection = "asc" | "desc";

export type DataExplorerSort = { key: string; direction: DataExplorerSortDirection };

/** Tham số 1 lượt tải trang (chế độ `loadPage`) — map thẳng sang PagedRequest của Backend (page, pageSize, search). */
export type DataExplorerPageQuery = {
  page: number;
  pageSize: number;
  search: string;
};

export type DataExplorerPage<T> = {
  items: T[];
  /** Tổng số bản ghi khớp điều kiện (PagedResult.totalItems); không biết được thì bỏ trống. */
  totalItems?: number;
  /**
   * Còn trang sau hay không. Bỏ trống thì template tự suy ra từ `totalItems` và số dòng trả về
   * (trang trả về ít hơn pageSize = trang cuối).
   */
  hasMore?: boolean;
};

/**
 * Tải 1 trang từ server. Template hủy `signal` khi từ khóa đổi hoặc khi hàm này đổi identity
 * (module bọc bằng useCallback theo bộ lọc => đổi bộ lọc là tải lại từ trang 1).
 */
export type DataExplorerLoadPage<T> = (query: DataExplorerPageQuery, signal: AbortSignal) => Promise<DataExplorerPage<T>>;

/**
 * Bật kéo-thả sắp xếp ngay trên bảng (chỉ chế độ `rows`). Cột "#" thành cột STT: tay nắm kéo + ô số thứ tự
 * gõ được. Thả xong là tự lưu (không có nút Lưu), có Hoàn tác; lỗi thì bảng tự trả về thứ tự cũ.
 */
export type DataExplorerReorder<T> = {
  /** Lưu thứ tự mới của TOÀN BỘ danh sách (đã sắp). Ném lỗi để template hoàn tác và báo lỗi. */
  onReorder: (orderedRows: T[]) => Promise<void>;
  /** Domain tạm khóa kéo-thả (vd. đang lọc theo trạng thái) — hiện câu này làm gợi ý. */
  disabledReason?: string;
};

export type DataExplorerDetailTab<T> = {
  id: string;
  label: string;
  /** Nội dung của tab cho dòng đang chọn — thường là một bảng nhỏ. */
  render: (row: T) => ReactNode;
};

/**
 * Các bảng liên quan hiện ngay dưới bảng chính khi bấm một dòng (master–detail), không rời danh sách.
 * Domain khai báo tab; bấm lại dòng đang chọn thì bỏ chọn.
 */
export type DataExplorerDetail<T> = {
  tabs: DataExplorerDetailTab<T>[];
  /** Chú thích ngắn bên phải hàng tab (vd. mã đơn · tên khách). */
  getTitle?: (row: T) => ReactNode;
};

/**
 * Nhóm dữ liệu để LỌC theo nghiệp vụ của màn (hiện ở panel "Nhóm dữ liệu" bên trái): chọn một nhóm thì lưới chỉ còn
 * bản ghi thuộc nhóm đó. Chỉ chế độ `rows` (dữ liệu đã tải đủ). Số đếm do template tự tính từ `rows`.
 */
export type DataExplorerPanelGroups<T> = {
  /** Tiêu đề mục trong panel, vd. "Trạng thái", "Module". */
  title: string;
  /** `indent`: cấp thụt lề (0, 1, 2...) khi các nhóm có dạng cây (vd. danh mục cha–con). */
  options: { id: string; label: string; indent?: number }[];
  /** Bản ghi có thuộc nhóm `optionId` không. */
  belongsTo: (row: T, optionId: string) => boolean;
};

/**
 * Gom bản ghi trên lưới thành các nhóm có tiêu đề, bấm để thu/mở (chỉ chế độ `rows`). Bản ghi cùng nhóm nên nằm
 * liền nhau trong `rows`; thứ tự nhóm = thứ tự xuất hiện đầu tiên.
 */
export type DataExplorerRowGroups<T> = {
  /** Nhóm theo cái gì — hiện ở chân bảng, vd. "Tháng tạo". */
  title: string;
  getKey: (row: T) => string;
  getLabel: (key: string, rows: T[]) => ReactNode;
  /** Mặc định lúc mới vào màn: mở nhóm đầu / không mở nhóm nào / mở hết. Mặc định "first". */
  defaultOpen?: "first" | "none" | "all";
};

/** Một mục của menu chuột phải. */
export type DataExplorerMenuItem =
  | "separator"
  | {
      id: string;
      label: string;
      onSelect: () => void;
      danger?: boolean;
      disabled?: boolean;
    };
