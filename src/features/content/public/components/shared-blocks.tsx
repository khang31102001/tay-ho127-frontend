import type { ReactNode } from "react";

import type { SectionType } from "@/features/content/page-sections/types/page-section.types";

import type { PublicPageSection } from "../types/public-content.types";
import { BannerSection } from "./BannerSection";

/**
 * Cách vẽ từng loại khối dùng chung (danh sách loại: SHARED_BLOCK_KINDS trong page-sections/types/page-templates.ts).
 * Component trả null khi không có gì để hiện (vd. section banner chưa gắn banner đang chạy) — khối tự biến mất.
 */
export type SharedBlockOptions = {
  /** Khối là phần hiện đầu tiên của trang — cần chừa chỗ cho Header cố định. */
  isFirst: boolean;
};

const SHARED_BLOCK_RENDERERS: Partial<
  Record<SectionType, (section: PublicPageSection, options: SharedBlockOptions) => ReactNode>
> = {
  banner: (section, { isFirst }) => <BannerSection section={section} offsetHeader={isFirst} />,
};

/** Khối dùng chung có nội dung để hiện không (banner: có banner đang chạy). Dùng để biết khối nào thật sự đứng đầu trang. */
export function hasSharedBlockContent(section: PublicPageSection | undefined): boolean {
  return section?.sectionKind === "banner" ? section.banners.length > 0 : false;
}

/** Khối dùng chung cho section; null nếu loại section không phải khối dùng chung. */
export function renderSharedBlock(
  section: PublicPageSection | undefined,
  options: SharedBlockOptions = { isFirst: false },
): ReactNode {
  const render = section ? SHARED_BLOCK_RENDERERS[section.sectionKind as SectionType] : undefined;
  return section && render ? render(section, options) : null;
}
