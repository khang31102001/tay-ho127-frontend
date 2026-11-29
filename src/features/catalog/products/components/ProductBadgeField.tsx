"use client";

import { Check } from "lucide-react";

import { cn } from "@/core/utils/cn";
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

/**
 * Ô badge của sản phẩm: bấm một nhãn gợi ý (chữ + màu mặc định của nhãn), hoặc gõ chữ tùy ý vào ô "Chữ
 * trên nhãn" — kể cả sửa chữ của nhãn vừa chọn — rồi chọn màu. Có xem trước đúng như trên Site.
 */
export function ProductBadgeField({ badge, badgeColor, onChange }: ProductBadgeFieldProps) {
  const text = badge ?? "";
  const trimmed = text.trim();
  const activeColor = resolveBadgeColorKey(trimmed, badgeColor);
  const preview = resolveProductBadge(trimmed, badgeColor);
  const isSystemCode = trimmed !== "" && isSystemBadgeCode(trimmed);

  return (
    <fieldset className="space-y-3 rounded-admin border border-admin-border p-3">
      <legend className={cn(adminFieldLabelClassName, "px-1")}>Badge — nhãn nổi bật trên Site (tùy chọn)</legend>

      <div>
        <p className="text-[12px] font-semibold text-admin-muted">Chọn nhãn có sẵn</p>
        <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Nhãn có sẵn">
          <button
            type="button"
            onClick={() => onChange({ badge: undefined, badgeColor: undefined })}
            aria-pressed={trimmed === ""}
            className={cn(
              chipClassName,
              "border border-admin-border bg-admin-surface text-admin-muted hover:border-admin-focus",
              trimmed === "" && "ring-2 ring-admin-focus ring-offset-1",
            )}
          >
            Không có nhãn
          </button>

          {PRODUCT_BADGES.map((option) => {
            const isSelected = trimmed === option.label;
            const color = PRODUCT_BADGE_COLORS.find((item) => item.key === option.color);

            return (
              <button
                key={option.label}
                type="button"
                onClick={() => onChange({ badge: option.label, badgeColor: option.color })}
                aria-pressed={isSelected}
                className={cn(chipClassName, color?.className, "hover:opacity-90", isSelected && "ring-2 ring-admin-focus ring-offset-1")}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <label className={cn(adminFieldLabelClassName, "font-semibold")}>
        <span className="flex items-baseline justify-between gap-2">
          Chữ trên nhãn — sửa hoặc gõ nhãn tùy chỉnh
          <span className="text-[11px] font-normal text-admin-muted">
            {text.length}/{PRODUCT_BADGE_MAX_LENGTH}
          </span>
        </span>
        <input
          type="text"
          value={text}
          maxLength={PRODUCT_BADGE_MAX_LENGTH}
          placeholder="vd. Bán chạy nhất tuần"
          onChange={(event) =>
            onChange({
              badge: event.target.value === "" ? undefined : event.target.value,
              // Giữ màu đang thấy để sửa chữ của nhãn có sẵn không làm đổi màu.
              badgeColor: event.target.value.trim() === "" ? undefined : activeColor,
            })
          }
          className={adminFieldInputClassName}
        />
      </label>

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
