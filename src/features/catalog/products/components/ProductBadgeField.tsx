"use client";

import { useId } from "react";
import { Check } from "lucide-react";

import { cn } from "@/core/utils/cn";
import { AdminCombobox, type AdminComboboxSuggestion } from "@/shared/admin/templates/AdminCombobox";
import { adminFieldInputClassName, adminFieldLabelClassName } from "@/shared/admin/templates/formFieldClassName";

import {
  LEGACY_PRODUCT_BADGE_CLASS,
  PRODUCT_BADGES,
  PRODUCT_BADGE_COLORS,
  PRODUCT_BADGE_MAX_LENGTH,
  isSystemBadgeCode,
  resolveBadgeColorKey,
  resolveProductBadge,
} from "../constants/product-badges";

type ProductBadgeFieldProps = {
  badge: string | undefined;
  badgeColor: string | undefined;
  onChange: (value: { badge: string | undefined; badgeColor: string | undefined }) => void;
};

const chipClassName = "inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-bold leading-none transition";

/** Gợi ý trong dropdown: mỗi nhãn có sẵn hiện đúng chip màu như trên Site. */
const suggestions: AdminComboboxSuggestion[] = PRODUCT_BADGES.map((option) => ({
  value: option.label,
  label: (
    <span className={cn(chipClassName, PRODUCT_BADGE_COLORS.find((color) => color.key === option.color)?.className)}>
      {option.label}
    </span>
  ),
}));

/**
 * Ô badge của sản phẩm: một ô nhập có dropdown gợi ý — chọn nhãn có sẵn (chữ + màu mặc định của nhãn), hoặc
 * gõ chữ tùy ý (danh sách lọc theo chữ gõ, kể cả sửa chữ của nhãn vừa chọn), rồi chọn màu. Nút × bỏ nhãn.
 * Có xem trước đúng như trên Site.
 */
export function ProductBadgeField({ badge, badgeColor, onChange }: ProductBadgeFieldProps) {
  const inputId = useId();
  const text = badge ?? "";
  const trimmed = text.trim();
  const activeColor = resolveBadgeColorKey(trimmed, badgeColor);
  const preview = resolveProductBadge(trimmed, badgeColor);
  const isSystemCode = trimmed !== "" && isSystemBadgeCode(trimmed);

  return (
    <fieldset className="space-y-3 rounded-admin border border-admin-border p-3">
      <legend className={cn(adminFieldLabelClassName, "px-1")}>Badge — nhãn nổi bật trên Site (tùy chọn)</legend>

      <div>
        <label htmlFor={inputId} className={cn(adminFieldLabelClassName, "flex items-baseline justify-between gap-2 font-semibold")}>
          Chữ trên nhãn — chọn gợi ý hoặc gõ nhãn tùy chỉnh
          <span className="text-[11px] font-normal text-admin-muted">
            {text.length}/{PRODUCT_BADGE_MAX_LENGTH}
          </span>
        </label>
        <AdminCombobox
          id={inputId}
          value={text}
          maxLength={PRODUCT_BADGE_MAX_LENGTH}
          placeholder="Không có nhãn — chọn hoặc gõ"
          suggestions={suggestions}
          onChange={(value) =>
            onChange({
              badge: value === "" ? undefined : value,
              // Giữ màu đang thấy để sửa chữ của nhãn có sẵn không làm đổi màu.
              badgeColor: value.trim() === "" ? undefined : activeColor,
            })
          }
          onSelectSuggestion={(suggestion) =>
            onChange({
              badge: suggestion.value,
              badgeColor: PRODUCT_BADGES.find((option) => option.label === suggestion.value)?.color,
            })
          }
          onClear={() => onChange({ badge: undefined, badgeColor: undefined })}
          renderCustomOption={(value) => <>Dùng nhãn tùy chỉnh “{value}”</>}
          wrapperClassName="mt-1.5"
          className={adminFieldInputClassName.replace("mt-1.5 ", "")}
        />
      </div>

      {trimmed !== "" && (
        <div>
          <p className="text-[12px] font-semibold text-admin-muted">Màu nhãn</p>
          <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Màu nhãn">
            {PRODUCT_BADGE_COLORS.map((color) => {
              const isSelected = activeColor === color.key;

              return (
                <button
                  key={color.key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={color.name}
                  title={color.name}
                  onClick={() => onChange({ badge, badgeColor: color.key })}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full transition hover:scale-110",
                    color.className,
                    isSelected && "ring-2 ring-admin-focus ring-offset-2",
                  )}
                >
                  {isSelected && <Check className="size-4" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {trimmed !== "" && (
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-admin-muted">
          Xem trước:
          {preview ? (
            <span className={cn(chipClassName, preview.className)}>{preview.label}</span>
          ) : (
            <>
              <span className={cn(chipClassName, LEGACY_PRODUCT_BADGE_CLASS)}>{trimmed}</span>
              {isSystemCode && <span>— mã hệ thống, không hiện trên Site. Chọn nhãn khác hoặc bỏ nhãn.</span>}
            </>
          )}
        </div>
      )}
    </fieldset>
  );
}
