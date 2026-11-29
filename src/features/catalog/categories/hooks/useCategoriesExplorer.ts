"use client";

import { useMemo } from "react";

import { useAsyncData } from "@/shared/hooks/useAsyncData";

import type { ManagedCategory } from "../types/category.types";
import { deleteCategory, listCategories } from "../services/category.service";
import { flattenCategoryTree } from "../utils/category-tree";

export type CategoryRow = ManagedCategory & {
  parentName: string;
  /** Cấp trong cây (0 = gốc), để thụt lề tên. */
  depth: number;
  /** STT theo cây ("2.1"), khớp thứ tự đã kéo-thả và thứ tự trên Site. */
  position: string;
  positionSortKey: string;
};

export function useCategoriesExplorer() {
  const { data, isLoading, error, reload } = useAsyncData(listCategories, [], {
    fallbackError: "Không thể tải danh mục.",
  });

  const categories = useMemo(() => data ?? [], [data]);

  // Thứ tự mặc định của bảng = thứ tự cây (cha trước, con theo sortOrder) — đúng thứ tự vừa sắp xếp.
  const rows = useMemo<CategoryRow[]>(() => {
    const nameById = new Map(categories.map((category) => [category.id, category.name]));

    return flattenCategoryTree(categories).map(({ category, depth, position, positionSortKey }) => ({
      ...category,
      parentName: category.parentId ? nameById.get(category.parentId) ?? "—" : "—",
      depth,
      position,
      positionSortKey,
    }));
  }, [categories]);

  async function handleDelete(category: ManagedCategory) {
    await deleteCategory(category.id);
    await reload();
  }

  return {
    categories,
    rows,
    isLoading,
    loadError: error,
    handleDelete,
    reload,
  };
}
