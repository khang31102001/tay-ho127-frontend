"use client";

import { DataEditor } from "@/shared/admin/templates/DataEditor/DataEditor";
import { AdminCollapsibleSection } from "@/shared/admin/templates/AdminCollapsibleSection";
import {
  adminFieldInputClassName,
  adminFieldLabelClassName,
  adminPriceInputClassName,
} from "@/shared/admin/templates/formFieldClassName";
import { useAdminAuth } from "@/features/admin-auth";
import { MediaMultiPicker, MediaPicker } from "@/features/media/components/MediaPicker";
import { MediaRichTextEditor } from "@/features/media/components/MediaRichTextEditor";
import { SeoFieldsForm, StructuredDataSection } from "@/features/seo";

import { useProductEditor } from "../hooks/useProductEditor";
import { PRODUCT_CONTENT_MAX_WORDS } from "../types/product.types";
import { ProductBadgeField } from "./ProductBadgeField";
import { ProductEditorTools } from "./ProductEditorTools";

import { AdminSelect } from "@/shared/admin/templates/AdminSelect";
import { PriceInput } from "@/shared/admin/templates/PriceInput";

type ProductEditorProps = {
  id?: string;
};

/** Đếm từ của nội dung HTML (bỏ thẻ) để hiện tóm tắt "N / tối đa từ" ngay trên tiêu đề nhóm đang thu gọn. */
function countWords(html: string | undefined) {
  const text = (html ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim();
  return text ? text.split(/\s+/).length : 0;
}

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

  const categoryName = categoryOptions.find((category) => category.id === form.categoryId)?.name;
  const selectedModifierCount = form.modifierGroupIds.length;
  const contentWords = countWords(form.content);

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
      tools={
        <ProductEditorTools
          currentProductId={id}
          status={form.status}
          onStatusChange={(status) => updateField("status", status)}
          updateField={updateField}
        />
      }
    >
      {/* Ô bắt buộc (tên, danh mục, giá) nằm ở nhóm mở sẵn — nhóm thu gọn gỡ nội dung khỏi DOM nên `required` ở đó không kiểm tra được. */}
      <AdminCollapsibleSection
        title="Thông tin cơ bản"
        defaultOpen
        summary={[form.name || "Chưa đặt tên", categoryName].filter(Boolean).join(" · ")}
      >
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
            Giá bán
            <PriceInput
              required
              value={form.price}
              onValueChange={(price) => updateField("price", price ?? 0)}
              placeholder="vd. 15.500"
              wrapperClassName="mt-1.5"
              className={adminPriceInputClassName}
            />
          </label>
        </div>

        <ProductBadgeField
          badge={form.badge}
          badgeColor={form.badgeColor}
          onChange={({ badge, badgeColor }) => {
            updateField("badge", badge);
            updateField("badgeColor", badgeColor);
          }}
        />

        <label className={adminFieldLabelClassName}>
          Mô tả ngắn (tùy chọn)
          <textarea
            value={form.description ?? ""}
            onChange={(event) => updateField("description", event.target.value)}
            rows={3}
            className={`${adminFieldInputClassName} h-auto resize-none py-2`}
          />
        </label>
      </AdminCollapsibleSection>

      <AdminCollapsibleSection
        title="Hình ảnh"
        defaultOpen
        summary={`${form.mediaIds.length} ảnh · ${form.thumbnailMediaId ? "đã chọn ảnh đại diện" : "dùng ảnh đầu làm ảnh đại diện"}`}
      >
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
      </AdminCollapsibleSection>

      <AdminCollapsibleSection
        title="Mô tả chi tiết"
        summary={contentWords > 0 ? `${contentWords} / ${PRODUCT_CONTENT_MAX_WORDS} từ` : "Chưa có nội dung (tùy chọn)"}
      >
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
      </AdminCollapsibleSection>

      <AdminCollapsibleSection
        title="Tùy chọn món"
        summary={
          modifierGroupOptions.length === 0
            ? "Chưa có nhóm tùy chọn nào"
            : `${selectedModifierCount} / ${modifierGroupOptions.length} nhóm được chọn (tùy chọn)`
        }
      >
        {modifierGroupOptions.length === 0 ? (
          <p className="text-admin-sm text-admin-textSecondary">
            Chưa có nhóm tùy chọn nào — tạo tại Catalog → Tùy chọn món (Modifier).
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {modifierGroupOptions.map((group) => (
              <label
                key={group.id}
                className="flex items-center gap-3 rounded-admin border border-admin-border px-3 py-2 text-admin-sm font-medium text-admin-text"
              >
                <input
                  type="checkbox"
                  checked={form.modifierGroupIds.includes(group.id)}
                  onChange={() => toggleModifierGroup(group.id)}
                  className="size-4 shrink-0 accent-admin-primary"
                />
                <span className="truncate">
                  {group.name} ({group.options.length} lựa chọn)
                </span>
              </label>
            ))}
          </div>
        )}
      </AdminCollapsibleSection>

      <AdminCollapsibleSection
        title="SEO & chia sẻ"
        summary="Tiêu đề, mô tả, ảnh chia sẻ, dữ liệu có cấu trúc (tùy chọn)"
      >
        {seoSettings ? (
          <>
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
          </>
        ) : (
          <p className="text-admin-sm text-admin-textSecondary">Đang tải cài đặt SEO...</p>
        )}
      </AdminCollapsibleSection>
    </DataEditor>
  );
}
