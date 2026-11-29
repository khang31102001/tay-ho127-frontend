import type { ManagedCategory } from "../types/category.types";

/** Khóa nhóm anh em: id cha, hoặc ROOT cho danh mục cấp gốc. */
export const ROOT_KEY = "__root__";

export function parentKeyOf(category: ManagedCategory, existingIds: ReadonlySet<string>): string {
  // Cha không còn tồn tại (dữ liệu lệch) → coi như cấp gốc để danh mục không bị "mất" khỏi cây.
  return category.parentId && existingIds.has(category.parentId) ? category.parentId : ROOT_KEY;
}

function compareSiblings(left: ManagedCategory, right: ManagedCategory): number {
  return left.sortOrder - right.sortOrder || left.name.localeCompare(right.name, "vi");
}

/** Id con theo thứ tự hiển thị (sortOrder rồi tên — đúng thứ tự Backend/Site dùng), nhóm theo cha. */
export function groupChildIds(categories: readonly ManagedCategory[]): Map<string, string[]> {
  const ids = new Set(categories.map((category) => category.id));
  const groups = new Map<string, ManagedCategory[]>();

  for (const category of categories) {
    const key = parentKeyOf(category, ids);
    groups.set(key, [...(groups.get(key) ?? []), category]);
  }

  return new Map([...groups].map(([key, siblings]) => [key, [...siblings].sort(compareSiblings).map((category) => category.id)]));
}

export type CategoryTreeRow = {
  category: ManagedCategory;
  depth: number;
  /** STT theo cây, vd. "2.1" = danh mục thứ 1 của nhóm thứ 2. */
  position: string;
  /** Khóa sắp xếp giữ đúng thứ tự cây khi sắp theo cột STT ("002.001"). */
  positionSortKey: string;
};

/** Duyệt cây theo thứ tự hiển thị → danh sách phẳng cha trước con, kèm STT dạng "1.2.3". */
export function flattenCategoryTree(categories: readonly ManagedCategory[]): CategoryTreeRow[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const childIds = groupChildIds(categories);
  const rows: CategoryTreeRow[] = [];
  const visited = new Set<string>();

  function visit(parentKey: string, depth: number, prefix: number[]) {
    (childIds.get(parentKey) ?? []).forEach((id, index) => {
      const category = byId.get(id);
      if (!category || visited.has(id)) return;
      visited.add(id);

      const path = [...prefix, index + 1];
      rows.push({
        category,
        depth,
        position: path.join("."),
        positionSortKey: path.map((part) => String(part).padStart(3, "0")).join("."),
      });
      visit(id, depth + 1, path);
    });
  }

  visit(ROOT_KEY, 0, []);
  return rows;
}
