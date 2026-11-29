"use client";

import { useEffect, useMemo, useState } from "react";

import { isSameOrder, moveItem } from "@/shared/admin/templates/SortableList";

import type { ManagedCategory } from "../types/category.types";
import { reorderCategories } from "../services/category.service";
import { ROOT_KEY, groupChildIds } from "../utils/category-tree";

/**
 * Thứ tự nháp của cây danh mục khi kéo-thả: mỗi nhóm anh em (cùng cha) là một danh sách id. Lưu = gọi
 * reorder cho từng nhóm đã đổi — Backend đánh lại sortOrder 1..n, nên STT luôn liền mạch sau khi lưu.
 * Chỉ đổi thứ tự trong cùng cha; đổi danh mục cha vẫn làm ở form sửa danh mục.
 */
export function useCategoriesReorder(categories: readonly ManagedCategory[], onSaved: () => Promise<void> | void) {
  const savedGroups = useMemo(() => groupChildIds(categories), [categories]);
  const [groups, setGroups] = useState(savedGroups);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setGroups(savedGroups);
  }, [savedGroups]);

  const changedKeys = useMemo(
    () => [...groups].filter(([key, ids]) => !isSameOrder(ids, savedGroups.get(key) ?? [])).map(([key]) => key),
    [groups, savedGroups],
  );

  function move(parentKey: string, fromIndex: number, toIndex: number) {
    setGroups((previous) => {
      const next = new Map(previous);
      next.set(parentKey, moveItem(previous.get(parentKey) ?? [], fromIndex, toIndex));
      return next;
    });
  }

  function discard() {
    setGroups(savedGroups);
    setSaveError(null);
  }

  async function save() {
    if (changedKeys.length === 0) return;
    setIsSaving(true);
    setSaveError(null);

    try {
      await Promise.all(
        changedKeys.map((key) => reorderCategories(key === ROOT_KEY ? null : key, groups.get(key) ?? [])),
      );
      await onSaved();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Không thể lưu thứ tự danh mục.");
    } finally {
      setIsSaving(false);
    }
  }

  return { groups, changedCount: changedKeys.length, isSaving, saveError, move, discard, save };
}
