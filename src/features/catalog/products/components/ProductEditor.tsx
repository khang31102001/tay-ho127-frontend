"use client";

import { useState } from "react";

import { DataEditor } from "@/shared/admin/templates/DataEditor/DataEditor";
import {
  adminFieldInputClassName,
  adminFieldLabelClassName,
} from "@/shared/admin/templates/formFieldClassName";
import type { EntityStatus } from "@/shared/admin/templates/StatusBadge";
import { useAdminAuth } from "@/features/admin-auth";
import { MediaMultiPicker, MediaPicker } from "@/features/media/components/MediaPicker";
import { MediaRichTextEditor } from "@/features/media/components/MediaRichTextEditor";
import { Tabs, type TabItem } from "@/shared/ui/Tabs";
import { SeoFieldsForm, StructuredDataSection } from "@/features/seo";

import { useProductEditor } from "../hooks/useProductEditor";
import { PRODUCT_CONTENT_MAX_WORDS } from "../types/product.types";
import { LEGACY_PRODUCT_BADGE_CLASS, PRODUCT_BADGES, findProductBadge } from "../constants/product-badges";

import { AdminSelect } from "@/shared/admin/templates/AdminSelect";

/** Nhãn màu trong ô chọn badge — cùng màu với badge trên Site. */
function BadgeChip({ label, className }: { label: string; className: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-bold ${className}`}>{label}</span>;
}

type ProductEditorProps = {
  id?: string;
};

const TABS: TabItem[] = [
  { id: "general", label: "Chung" },
  { id: "seo", label: "SEO" },
];

export function ProductEditor({ id }: ProductEditorProps) {
  const {
    form,
    updateField,
    toggleModifierGroup,
    categoryOptions,
    mediaOptions,
    thumbnailMediaOptions,
    addUploadedMedia,
    isLoadingOptions,
    modifierGroupOptions,
    seo,
    seoSettings,
    schema,
    generatedSchemaPreview,
    isLoading,
    loadError,
    isEditMode,
    handleSave,
    handleDelete,
    goToExplore,
  } = useProductEditor({ id });
  const { hasPermission } = useAdminAuth();
  const [activeTab, setActiveTab] = useState("general");

  return (
    <DataEditor
      title={isEditMode ? "Sửa sản phẩm" : "Thêm sản phẩm"}
      backHref="/admin/catalog/products"
      isLoading={isLoading}
      loadError={loadError}
      onSave={handleSave}
      onSaved={goToExplore}
      onDelete={isEditMode && hasPermission("products.delete") ? handleDelete : undefined}
      deleteConfirmDescription="Sản phẩm cũng bị gỡ khỏi mọi thực đơn. Đơn hàng cũ không bị ảnh hưởng. Hành động này không thể hoàn tác."
      onDeleted={goToExplore}
    >
      <Tabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "seo" ? (
        seoSettings && (
          <div className="pt-5">
            <SeoFieldsForm
              form={seo.form}
              updateField={seo.updateField}
              mediaOptions={mediaOptions}
              onMediaUploaded={addUploadedMedia}
              entityDefaults={{
                title: form.name,
                description: form.description ?? "",
                imageMediaId: form.thumbnailMediaId ?? form.mediaIds[0] ?? null,
              }}
              settings={seoSettings}
              previewUrl={isEditMode ? `/thuc-don/${id}` : null}
            />

            {isEditMode && (
              <StructuredDataSection
                schemaTypeLabel="Product"
                generatedPreview={generatedSchemaPreview}
                form={schema.form}
                updateField={schema.updateField}
                jsonError={schema.jsonError}
              >
                <label className={adminFieldLabelClassName}>
                  SKU (tùy chọn)
                  <input
                    type="text"
                    value={schema.form.config?.sku ?? ""}
                    onChange={(event) => schema.updateConfigField("sku", event.target.value)}
                    className={adminFieldInputClassName}
                  />
                </label>

                <label className={adminFieldLabelClassName}>
                  Brand (tùy chọn)
                  <input
                    type="text"
                    value={schema.form.config?.brand ?? ""}
                    onChange={(event) => schema.updateConfigField("brand", event.target.value)}
                    className={adminFieldInputClassName}
                  />
                </label>
              </StructuredDataSection>
            )}
          </div>
        )
      ) : (
      <div className="space-y-4 pt-5">
      <label className={adminFieldLabelClassName}>
        Tên sản phẩm
        <input
          type="text"
          required
          value={form.name}
          onChange={(event) => updateField("name", event.target.value)}
          className={adminFieldInputClassName}
        />
      </label>

      <label className={adminFieldLabelClassName}>
        Slug (đường dẫn /thuc-don/…)
        <input
          type="text"
          value={form.slug}
          onChange={(event) => updateField("slug", event.target.value.trim().toLowerCase())}
          placeholder={isEditMode ? "Để trống = giữ slug hiện tại" : "Để trống = tự tạo từ tên sản phẩm"}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          title="Chữ thường không dấu, số và dấu gạch ngang, vd. banh-cuon-nhan-thit"
          className={adminFieldInputClassName}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={adminFieldLabelClassName}>
          Danh mục
          <AdminSelect
            required
            value={form.categoryId}
            onChange={(event) => updateField("categoryId", event.target.value)}
            className={adminFieldInputClassName}
          >
            <option value="" disabled>
              Chọn danh mục
            </option>

            {categoryOptions.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </AdminSelect>
        </label>

        <label className={adminFieldLabelClassName}>
          Giá bán (đ)
          <input
            type="number"
            min={0}
            required
            value={form.price}
            onChange={(event) => updateField("price", Number(event.target.value))}
            className={adminFieldInputClassName}
          />
        </label>
      </div>

      <label className={adminFieldLabelClassName}>
        Badge — nhãn nổi bật trên Site (tùy chọn)
        <AdminSelect
          value={form.badge ?? ""}
          onChange={(event) => updateField("badge", event.target.value)}
          className={adminFieldInputClassName}
        >
          <option value="">
            <span className="text-admin-muted">Không có nhãn</span>
          </option>

          {PRODUCT_BADGES.map((badge) => (
            <option key={badge.label} value={badge.label}>
              <BadgeChip label={badge.label} className={badge.className} />
            </option>
          ))}

          {/* Nhãn ngoài danh sách (gõ tay cũ / mã seed): vẫn hiện để không tự đổi dữ liệu khi lưu; Site không hiện nhãn này. */}
          {form.badge && !findProductBadge(form.badge) && (
            <option value={form.badge}>
              <BadgeChip label={form.badge} className={LEGACY_PRODUCT_BADGE_CLASS} />
              <span className="ml-2 text-admin-muted">(không hiện trên Site — chọn nhãn khác hoặc bỏ nhãn)</span>
            </option>
          )}
        </AdminSelect>
      </label>

      <label className={adminFieldLabelClassName}>
        Mô tả ngắn (tùy chọn)
        <textarea
          value={form.description ?? ""}
          onChange={(event) => updateField("description", event.target.value)}
          rows={3}
          className={`${adminFieldInputClassName} h-auto resize-none py-2`}
        />
      </label>

      <div>
        <span className={adminFieldLabelClassName}>Mô tả chi tiết (tùy chọn)</span>
        <div className="mt-1.5">
          <MediaRichTextEditor
            value={form.content ?? ""}
            onChange={(html) => updateField("content", html)}
            mediaOptions={mediaOptions}
            isLoadingMedia={isLoadingOptions}
            category="products"
            onMediaUploaded={addUploadedMedia}
            placeholder="Giới thiệu chi tiết món ăn: nguyên liệu, cách làm, cách thưởng thức..."
            maxWords={PRODUCT_CONTENT_MAX_WORDS}
          />
        </div>
      </div>

      <MediaPicker
        label="Ảnh đại diện"
        hint="Một ảnh, hiển thị trên thẻ món và đầu trang chi tiết. Để trống thì dùng ảnh đầu tiên của danh sách ảnh."
        mediaType="image"
        mediaOptions={thumbnailMediaOptions}
        category="products"
        selectedId={form.thumbnailMediaId ?? null}
        onChange={(mediaId) => updateField("thumbnailMediaId", mediaId ?? undefined)}
        isLoading={isLoadingOptions}
        allowUpload
        onMediaUploaded={addUploadedMedia}
      />

      <MediaMultiPicker
        label="Danh sách ảnh"
        hint="Thư viện ảnh của món, hiển thị theo thứ tự bên dưới (dùng nút mũi tên để sắp xếp)."
        mediaType="image"
        mediaOptions={mediaOptions}
        category="products"
        selectedIds={form.mediaIds}
        onChange={(mediaIds) => updateField("mediaIds", mediaIds)}
        isLoading={isLoadingOptions}
        allowUpload
        onMediaUploaded={addUploadedMedia}
      />

      <div>
        <span className={adminFieldLabelClassName}>Nhóm tùy chọn món (Modifier — tùy chọn)</span>

        {modifierGroupOptions.length === 0 ? (
          <p className="mt-2 text-[13px] text-brand-muted">
            Chưa có nhóm tùy chọn nào — tạo tại Catalog → Tùy chọn món (Modifier).
          </p>
        ) : (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {modifierGroupOptions.map((group) => (
              <label
                key={group.id}
                className="flex items-center gap-3 rounded-lg border border-brand-line px-3 py-2 text-[13px] font-medium text-brand-ink"
              >
                <input
                  type="checkbox"
                  checked={form.modifierGroupIds.includes(group.id)}
                  onChange={() => toggleModifierGroup(group.id)}
                  className="size-4 shrink-0 accent-brand-green"
                />
                <span className="truncate">
                  {group.name} ({group.options.length} lựa chọn)
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      <label className={adminFieldLabelClassName}>
        Trạng thái
        <AdminSelect
          value={form.status}
          onChange={(event) => updateField("status", event.target.value as EntityStatus)}
          className={adminFieldInputClassName}
        >
          <option value="active">Hoạt động</option>
          <option value="inactive">Ngừng hoạt động</option>
        </AdminSelect>
      </label>
      </div>
      )}
    </DataEditor>
  );
}
