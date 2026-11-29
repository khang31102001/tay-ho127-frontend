"use client";

import { useMemo } from "react";
import { ArrowLeft } from "lucide-react";

import { cn } from "@/core/utils/cn";
import { SortableList } from "@/shared/admin/templates/SortableList";
import { StatusBadge } from "@/shared/admin/templates/StatusBadge";
import { adminButtonClassName } from "@/shared/admin/templates/formFieldClassName";

import { useCategoriesReorder } from "../hooks/useCategoriesReorder";
import type { ManagedCategory } from "../types/category.types";
import { ROOT_KEY } from "../utils/category-tree";

type CategoriesReorderPanelProps = {
  categories: readonly ManagedCategory[];
  /** Tải lại danh sách sau khi lưu (Explorer hiện STT mới). */
  onSaved: () => Promise<void> | void;
  onClose: () => void;
};

/**
 * Màn sắp xếp danh mục: cây kéo-thả, mỗi cấp là một danh sách riêng (kéo trong cùng danh mục cha). Ô số
 * thứ tự cạnh tay nắm cho phép gõ vị trí bằng bàn phím. Lưu một lần cho mọi nhóm đã đổi.
 */
export function CategoriesReorderPanel({ categories, onSaved, onClose }: CategoriesReorderPanelProps) {
  const byId = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories]);
  const { groups, changedCount, isSaving, saveError, move, discard, save } = useCategoriesReorder(categories, async () => {
    await onSaved();
    onClose();
  });

  function renderGroup(parentKey: string, depth: number) {
    const ids = (groups.get(parentKey) ?? []).filter((id) => byId.has(id));
    if (ids.length === 0) return null;

    return (
      <SortableList
        items={ids}
        getKey={(id) => id}
        getLabel={(id) => byId.get(id)?.name ?? "danh mục"}
        onMove={(fromIndex, toIndex) => move(parentKey, fromIndex, toIndex)}
        disabled={isSaving}
        className={cn(depth > 0 && "-ml-14 mt-2 border-l-2 border-brand-line pl-2 sm:ml-0 sm:pl-3")}
        itemClassName={cn(depth > 0 && "bg-brand-cream/30")}
        renderItem={(id) => {
          const category = byId.get(id)!;

          return (
            <>
              <div className="flex min-h-8 items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-brand-ink" title={category.name}>
                  {category.name}
                </span>
                {/* Màn hẹp: bỏ badge trạng thái để tên không bị ép mất, chỉ chấm xám khi ngừng hoạt động. */}
                <span className="hidden shrink-0 sm:inline-flex">
                  <StatusBadge status={category.status} />
                </span>
                {category.status === "inactive" && (
                  <span className="size-2 shrink-0 rounded-full bg-brand-muted sm:hidden" title="Ngừng hoạt động" />
                )}
              </div>
              {renderGroup(id, depth + 1)}
            </>
          );
        }}
      />
    );
  }

  return (
    <section className="rounded-lg border border-brand-line bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-black text-brand-greenDark">Sắp xếp danh mục</h1>
          <p className="mt-1 text-[13px] text-brand-muted">
            Kéo tay nắm bên trái mỗi dòng hoặc gõ số thứ tự để đổi vị trí trong cùng danh mục cha. STT tự đánh lại sau khi lưu; Site
            hiển thị theo đúng thứ tự này.
          </p>
        </div>

        <button type="button" onClick={onClose} disabled={isSaving} className={adminButtonClassName.secondary}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Quay lại danh sách
        </button>
      </div>

      {categories.length === 0 ? (
        <p className="p-4 text-center text-[13px] text-brand-muted">Chưa có danh mục nào.</p>
      ) : (
        renderGroup(ROOT_KEY, 0)
      )}

      <div className="sticky bottom-0 -mx-4 -mb-4 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-b-lg border-t border-brand-line bg-white px-4 py-4 sm:-mx-6 sm:-mb-6 sm:px-6">
        <div>
          {changedCount > 0 ? (
            <p className="text-[13px] font-bold text-amber-600">{changedCount} nhóm đã đổi thứ tự, chưa lưu</p>
          ) : (
            <p className="text-[13px] text-brand-muted">Chưa có thay đổi</p>
          )}
          {saveError && <p className="text-[12px] font-bold text-red-600">{saveError}</p>}
        </div>

        <div className="flex items-center gap-3">
          <button type="button" onClick={discard} disabled={changedCount === 0 || isSaving} className={adminButtonClassName.secondary}>
            Hủy thay đổi
          </button>
          <button type="button" onClick={save} disabled={changedCount === 0 || isSaving} className={adminButtonClassName.primary}>
            {isSaving ? "Đang lưu..." : "Lưu thứ tự"}
          </button>
        </div>
      </div>
    </section>
  );
}
