import type { EntityStatus } from "@/shared/admin/templates/StatusBadge";

/**
 * Thực đơn bán (SalesMenu của Backend Catalog) — nguồn duy nhất cho cả Admin
 * lẫn Customer Site. Site tra thực đơn theo `code` (xem
 * features/menu/services/menu.service.ts: "thuc-don-chinh", "mon-yeu-thich",
 * "goi-y-them"), nên `code` không đổi được sau khi tạo.
 */
export type ManagedMenu = {
  id: string;
  code: string;
  name: string;
  status: EntityStatus;
  /** Vị trí trong danh sách (1..n) — cũng là thứ tự các khu thực đơn trên /thuc-don. Chỉ đọc, đổi bằng kéo-thả. */
  sortOrder?: number;
};
