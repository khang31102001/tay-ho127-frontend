"use client";

import { useEffect, useRef, useState } from "react";

/** Một nhóm thực đơn đang hiển thị trên /thuc-don. */
export interface MenuSectionNavItem {
  id: string;
  name: string;
  count: number;
}

/** id DOM của section — MenuGrid gắn vào thẻ <section>, nav cuộn tới đó. */
export function getMenuSectionAnchorId(sectionId: string): string {
  return `menu-section-${sectionId}`;
}

/**
 * Mép dưới của header cố định + hàng nav dính (mobile) — lớn hơn `scroll-mt-*` của
 * section trong MenuGrid để nhóm vừa bấm tới luôn được tính là "đang xem".
 */
const ACTIVE_OFFSET_PX = 140;

/**
 * Thêm phần này của chiều cao màn hình vào mốc: nhóm kế tiếp đã chiếm phần lớn
 * màn hình thì được tô sáng luôn, không chờ mép trên chạm sát header.
 */
const ACTIVE_VIEWPORT_RATIO = 0.25;

/** Sau khi bấm, giữ mục vừa chọn trong lúc trang đang cuộn mượt tới nơi. */
const CLICK_LOCK_MS = 900;

interface MenuSectionNavProps {
  sections: MenuSectionNavItem[];
}

/**
 * Điều hướng nhóm thực đơn của /thuc-don. Desktop: cột trái dính khi cuộn.
 * Mobile: hàng nút cuộn ngang dính dưới header. Bấm → cuộn tới nhóm; khi người
 * dùng tự cuộn, nhóm đang xem được tô sáng.
 */
export function MenuSectionNav({ sections }: MenuSectionNavProps) {
  const [activeId, setActiveId] = useState<string | null>(sections[0]?.id ?? null);
  const lockUntilRef = useRef(0);
  const listRef = useRef<HTMLUListElement>(null);

  // Theo dõi cuộn: nhóm đang xem = nhóm cuối cùng có mép trên đã qua mốc.
  useEffect(() => {
    if (sections.length === 0) return;

    let frame = 0;

    function updateActive() {
      frame = 0;
      if (Date.now() < lockUntilRef.current) return;

      const activeLine = ACTIVE_OFFSET_PX + window.innerHeight * ACTIVE_VIEWPORT_RATIO;
      let current = sections[0].id;
      for (const section of sections) {
        const element = document.getElementById(getMenuSectionAnchorId(section.id));
        if (element && element.getBoundingClientRect().top <= activeLine) {
          current = section.id;
        }
      }
      setActiveId(current);
    }

    function handleScroll() {
      if (frame === 0) frame = window.requestAnimationFrame(updateActive);
    }

    updateActive();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [sections]);

  // Mobile: giữ nút đang chọn nằm trong hàng cuộn ngang (chỉ cuộn ngang, không đụng cuộn trang).
  useEffect(() => {
    const list = listRef.current;
    if (!list || activeId === null || list.scrollWidth <= list.clientWidth) return;

    const button = list.querySelector<HTMLElement>(`[data-section-id="${activeId}"]`);
    if (!button) return;

    const left = button.offsetLeft - (list.clientWidth - button.offsetWidth) / 2;
    list.scrollTo({ left, behavior: "smooth" });
  }, [activeId]);

  function handleSelect(sectionId: string) {
    const element = document.getElementById(getMenuSectionAnchorId(sectionId));
    if (!element) return;

    lockUntilRef.current = Date.now() + CLICK_LOCK_MS;
    setActiveId(sectionId);
    element.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (sections.length === 0) return null;

  return (
    <nav
      aria-label="Nhóm thực đơn"
      className="sticky top-[64px] z-30 -mx-4 mb-6 bg-brand-cream/95 px-4 py-2 backdrop-blur md:top-[68px] lg:top-[92px] lg:z-10 lg:mx-0 lg:mb-0 lg:self-start lg:rounded-md lg:border lg:border-brand-red/40 lg:bg-white lg:p-3 lg:backdrop-blur-none"
    >
      <p className="mb-2 hidden text-[13px] font-extrabold uppercase tracking-wide text-brand-greenDark lg:block">
        Thực đơn
      </p>

      <ul
        ref={listRef}
        className="flex gap-2 overflow-x-auto [scrollbar-width:none] lg:flex-col lg:gap-1.5 lg:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        {sections.map((section) => {
          const isActive = section.id === activeId;

          return (
            <li key={section.id} className="shrink-0">
              <button
                type="button"
                data-section-id={section.id}
                aria-current={isActive ? "true" : undefined}
                onClick={() => handleSelect(section.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-md border px-3 py-1.5 text-left text-[13px] font-bold transition active:scale-95 ${
                  isActive
                    ? "border-brand-green bg-brand-green text-white"
                    : "border-brand-green/40 bg-white text-brand-greenDark hover:bg-brand-green/5"
                }`}
              >
                <span>{section.name}</span>
                <span className={`text-[12px] font-semibold ${isActive ? "text-white/80" : "text-brand-muted"}`}>
                  {section.count}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
