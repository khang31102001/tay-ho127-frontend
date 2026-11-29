"use client";

import { useMemo, useState } from "react";

import { listMenus } from "@/features/catalog/menus";
import { listProducts } from "@/features/catalog/products";
import { useAsyncData } from "@/shared/hooks/useAsyncData";

import type {
  ManagedMenuProduct,
  ManagedMenuProductRow,
} from "../types/menu-product.types";
import {
  deleteMenuProduct,
  listMenuProducts,
} from "../services/menu-product.service";

/** Giá trị bộ lọc "tất cả thực đơn". */
export const ALL_MENUS = "all";

export function useMenuProductsExplorer() {
  const [menuFilter, setMenuFilter] = useState<string>(ALL_MENUS);

  const { data, isLoading, error, reload } = useAsyncData(
    () => Promise.all([listMenuProducts(), listMenus(), listProducts()]),
    [],
    { fallbackError: "Không thể tải liên kết thực đơn – sản phẩm." },
  );

  const menus = useMemo(() => data?.[1] ?? [], [data]);

  // Mặc định: nhóm theo thực đơn (theo tên), trong mỗi thực đơn đúng thứ tự đã kéo-thả; STT = vị trí
  // trong thực đơn (1, 2, 3…) — cùng thứ tự Site hiển thị.
  const allRows = useMemo<ManagedMenuProductRow[]>(() => {
    const [menuProducts, menuList, products] = data ?? [[], [], []];
    const menuNameById = new Map(menuList.map((menu) => [menu.id, menu.name]));
    const productById = new Map(products.map((product) => [product.id, product]));

    const sorted = [...menuProducts].sort((left, right) => {
      const byMenu = (menuNameById.get(left.menuId) ?? "").localeCompare(menuNameById.get(right.menuId) ?? "", "vi");
      return byMenu || left.menuId.localeCompare(right.menuId) || left.sortOrder - right.sortOrder;
    });

    const positionByMenu = new Map<string, number>();
    return sorted.map((item) => {
      const product = productById.get(item.productId);
      const position = (positionByMenu.get(item.menuId) ?? 0) + 1;
      positionByMenu.set(item.menuId, position);

      return {
        ...item,
        menuName: menuNameById.get(item.menuId) ?? "—",
        productName: product?.name ?? "—",
        effectivePrice: item.priceOverride ?? product?.price ?? 0,
        position,
      };
    });
  }, [data]);

  const rows = useMemo(
    () => (menuFilter === ALL_MENUS ? allRows : allRows.filter((row) => row.menuId === menuFilter)),
    [allRows, menuFilter],
  );

  async function handleDelete(item: ManagedMenuProduct) {
    await deleteMenuProduct(item.id);
    await reload();
  }

  return {
    rows,
    menus,
    menuFilter,
    setMenuFilter,
    isLoading,
    loadError: error,
    handleDelete,
  };
}
