import { Fragment, type ReactNode } from "react";

import { orderBlockKeys, type PageSlot } from "../services/page-slot.service";
import { hasSharedBlockContent, renderSharedBlock } from "./shared-blocks";

type PageBlocksProps = {
  /** Các ô của trang theo thứ tự Admin sắp (listPageSlots). */
  slots: PageSlot[];
  /**
   * Khối RIÊNG của trang theo key ô ("hero", "timeline"...). Có key ở đây thì luôn dùng khối này (kể cả giá trị null =
   * cố ý không hiện); key không có ở đây thì vẽ theo loại khối dùng chung (banner...).
   */
  blocks: Record<string, ReactNode>;
  /** Khối lõi — luôn hiện; chưa có section thì nằm cuối trang. */
  coreKeys?: string[];
};

/**
 * Bộ vẽ trang dùng chung cho mọi trang Site: duyệt các ô theo thứ tự Admin sắp (Admin → Nội dung → Trang → Sections)
 * → khối riêng của trang, hoặc khối dùng chung theo loại section. Nhờ đó Admin thêm section banner vào trang nào, ở vị
 * trí nào (kể cả đầu trang, trên hero) thì Site hiện đúng chỗ đó mà không phải sửa code trang.
 */
export function PageBlocks({ slots, blocks, coreKeys = [] }: PageBlocksProps) {
  const sectionByKey = new Map(slots.map((slot) => [slot.key, slot.section]));
  // Khối riêng của trang (hero...) tự chừa chỗ cho Header; khối dùng chung đứng đầu trang thì PageBlocks báo cho nó biết.
  // Khối dùng chung rỗng (banner chưa có banner chạy) không tính là "đứng đầu".
  let isLeading = true;

  return (
    <>
      {orderBlockKeys(slots, coreKeys).map((key) => {
        let block: ReactNode;
        if (Object.prototype.hasOwnProperty.call(blocks, key)) {
          block = blocks[key];
          if (block) {
            isLeading = false;
          }
        } else {
          const section = sectionByKey.get(key);
          block = renderSharedBlock(section, { isFirst: isLeading });
          if (hasSharedBlockContent(section)) {
            isLeading = false;
          }
        }

        return <Fragment key={key}>{block}</Fragment>;
      })}
    </>
  );
}
