"use client";

import { useMemo, useState } from "react";

import { EditorToolsSection } from "@/shared/admin/templates/DataEditor/EditorToolsPanel";
import { adminButtonClassName, adminControlClassName } from "@/shared/admin/templates/formFieldClassName";
import type { EntityStatus } from "@/shared/admin/templates/StatusBadge";
import { useAsyncData } from "@/shared/hooks/useAsyncData";

import type { ProductFormValue } from "../hooks/useProductEditor";
import { listProducts } from "../services/product.service";

type InheritField = "price" | "categoryId" | "description" | "modifierGroupIds";

const INHERIT_FIELDS: { key: InheritField; label: string }[] = [
  { key: "price", label: "Giá bán" },
  { key: "categoryId", label: "Danh mục" },
  { key: "description", label: "Mô tả ngắn" },
  { key: "modifierGroupIds", label: "Nhóm tùy chọn món" },
];

type ProductEditorToolsProps = {
  /** Sản phẩm đang sửa (loại khỏi danh sách nguồn); undefined khi tạo mới. */
  currentProductId?: string;
  status: EntityStatus;
  onStatusChange: (status: EntityStatus) => void;
  updateField: <K extends keyof ProductFormValue>(field: K, value: ProductFormValue[K]) => void;
};

/**
 * Panel "Công cụ" của form sản phẩm: bật/tắt bán + "Kế thừa dữ liệu" — chép giá, danh mục, mô tả ngắn, nhóm tùy chọn
 * từ một sản phẩm có sẵn vào form (chỉ điền vào form, chưa lưu) để tạo món cùng loại nhanh hơn.
 */
export function ProductEditorTools({ currentProductId, status, onStatusChange, updateField }: ProductEditorToolsProps) {
  const products = useAsyncData(listProducts, [], { fallbackError: "Không thể tải danh sách sản phẩm." });
  const [sourceId, setSourceId] = useState("");
  const [selected, setSelected] = useState<Set<InheritField>>(new Set(["price", "categoryId"]));
  const [message, setMessage] = useState<string | null>(null);

  const sourceOptions = useMemo(
    () => (products.data ?? []).filter((product) => product.id !== currentProductId),
    [products.data, currentProductId],
  );
  const source = sourceOptions.find((product) => product.id === sourceId);
  const isActive = status === "active";

  function toggleField(field: InheritField) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(field)) next.delete(field);
      else next.add(field);
      return next;
    });
  }

  function applyInheritance() {
    if (!source) return;
    const applied: string[] = [];

    for (const { key, label } of INHERIT_FIELDS) {
      if (!selected.has(key)) continue;
      if (key === "price") updateField("price", source.price);
      if (key === "categoryId") updateField("categoryId", source.categoryId);
      if (key === "description") updateField("description", source.description ?? "");
      if (key === "modifierGroupIds") updateField("modifierGroupIds", [...source.modifierGroupIds]);
      applied.push(label.toLowerCase());
    }

    setMessage(applied.length > 0 ? `Đã điền: ${applied.join(", ")}. Chưa lưu.` : "Chưa chọn trường nào.");
  }

  return (
    <>
      <EditorToolsSection title="Trạng thái">
        <div className="flex items-center justify-between gap-3 text-admin-base text-admin-text">
          <span id="product-status-label">{isActive ? "Đang bán trên web" : "Tạm ẩn khỏi web"}</span>
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-labelledby="product-status-label"
            onClick={() => onStatusChange(isActive ? "inactive" : "active")}
            className={`relative h-5 w-9 shrink-0 rounded-full outline-none transition-colors duration-admin focus-visible:ring-2 focus-visible:ring-admin-focus ${
              isActive ? "bg-admin-primary" : "bg-admin-border"
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-[left] duration-admin ${
                isActive ? "left-[18px]" : "left-0.5"
              }`}
            />
          </button>
        </div>
      </EditorToolsSection>

      <EditorToolsSection title="Kế thừa dữ liệu">
        <p className="text-admin-sm text-admin-textSecondary">Lấy thông tin từ một sản phẩm có sẵn vào form này.</p>

        <select
          aria-label="Sản phẩm nguồn"
          value={sourceId}
          onChange={(event) => {
            setSourceId(event.target.value);
            setMessage(null);
          }}
          disabled={products.isLoading || sourceOptions.length === 0}
          className={`${adminControlClassName} w-full`}
        >
          <option value="">
            {products.isLoading ? "Đang tải sản phẩm..." : sourceOptions.length === 0 ? "Chưa có sản phẩm khác" : "Chọn sản phẩm nguồn"}
          </option>
          {sourceOptions.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
        </select>

        {products.error && (
          <p role="alert" className="text-admin-sm text-admin-dangerText">
            {products.error}
          </p>
        )}

        <fieldset className="flex flex-col gap-0.5" disabled={!source}>
          <legend className="sr-only">Trường cần lấy</legend>
          {INHERIT_FIELDS.map(({ key, label }) => (
            <label
              key={key}
              className="-mx-2 flex h-8 cursor-pointer items-center gap-2 rounded-admin px-2 text-admin-base text-admin-text hover:bg-admin-subtle has-[:disabled]:cursor-not-allowed has-[:disabled]:text-admin-muted"
            >
              <input
                type="checkbox"
                checked={selected.has(key)}
                onChange={() => toggleField(key)}
                className="size-4 accent-admin-primary"
              />
              {label}
            </label>
          ))}
        </fieldset>

        <button type="button" onClick={applyInheritance} disabled={!source} className={adminButtonClassName.primary}>
          Áp dụng vào form
        </button>

        <p aria-live="polite" className="text-admin-xs text-admin-textSecondary">
          {message ?? "Chỉ điền vào form, chưa lưu. Muốn bỏ thì không bấm Lưu."}
        </p>
      </EditorToolsSection>
    </>
  );
}
