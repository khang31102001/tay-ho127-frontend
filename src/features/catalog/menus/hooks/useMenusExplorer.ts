"use client";

import { useMemo } from "react";

import { useAsyncData } from "@/shared/hooks/useAsyncData";

import type { ManagedMenu } from "../types/menu.types";
import { deleteMenu, listMenus, reorderMenus } from "../services/menu.service";

export function useMenusExplorer() {
  const { data, isLoading, error, reload } = useAsyncData(listMenus, [], {
    fallbackError: "Không thể tải thực đơn.",
  });

  // Giữ identity ổn định: bảng kéo-thả coi `rows` đổi identity là dữ liệu mới từ Backend.
  const menus = useMemo(() => data ?? [], [data]);

  /** Lưu thứ tự sau khi kéo-thả (bảng đã đổi thứ tự trên màn trước; lỗi thì bảng tự hoàn tác). */
  async function handleReorder(orderedMenus: ManagedMenu[]) {
    await reorderMenus(orderedMenus.map((menu) => menu.id));
  }

  async function handleDelete(menu: ManagedMenu) {
    await deleteMenu(menu.id);
    await reload();
  }

  return {
    menus,
    isLoading,
    loadError: error,
    handleDelete,
    handleReorder,
    reload,
  };
}
