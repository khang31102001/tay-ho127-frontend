"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

type ControlValue = string | boolean;

/** Ô nhập "thường" trong form có giá trị để so sánh (bỏ nút, file). */
function readControl(element: Element): ControlValue | null {
  if (element instanceof HTMLInputElement) {
    if (element.type === "file" || element.type === "button" || element.type === "submit") return null;
    return element.type === "checkbox" || element.type === "radio" ? element.checked : element.value;
  }
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return element.value;
  return null;
}

/**
 * Phát hiện "form có thay đổi chưa lưu" mà không cần domain khai báo gì: nhớ giá trị BAN ĐẦU của từng ô nhập (lần đầu
 * thấy nó sau khi form tải xong) rồi so lại mỗi lần người dùng nhập/chọn/bấm nút. Ô nằm trong nhóm thu gọn chỉ xuất hiện
 * khi mở nhóm — lúc đó mới ghi nhận giá trị ban đầu; đã phát hiện thay đổi thì giữ nguyên "có thay đổi" kể cả khi nhóm
 * chứa ô bị thu gọn/gỡ khỏi DOM. Ô soạn thảo rich text (contentEditable) không có giá trị trong DOM form nên mọi lần
 * gõ vào đó được tính là có thay đổi.
 *
 * Giới hạn: thay đổi không làm đổi giá trị ô nhập nào (vd. chọn ảnh bằng nút trong thư viện media) không bắt được —
 * vì vậy nút Lưu luôn dùng được; trạng thái "có thay đổi" chỉ là gợi ý, không phải điều kiện để lưu.
 */
export function useFormDirty(formRef: RefObject<HTMLFormElement | null>, isReady: boolean) {
  const [isDirty, setIsDirty] = useState(false);
  const wasDirty = useRef(false);

  useEffect(() => {
    const form = formRef.current;
    if (!isReady || !form) return;

    const initialValues = new WeakMap<Element, ControlValue>();
    let isTracking = false;
    wasDirty.current = false;

    /** Ghi nhận giá trị ban đầu của các ô chưa từng thấy; trả về true nếu có ô đã khác giá trị ban đầu. */
    function scan(): boolean {
      let hasChange = false;
      for (const element of Array.from((form as HTMLFormElement).elements)) {
        const value = readControl(element);
        if (value === null) continue;
        if (!initialValues.has(element)) initialValues.set(element, value);
        else if (initialValues.get(element) !== value) hasChange = true;
      }
      return hasChange;
    }

    function recompute(forceDirty = false) {
      if (!isTracking) return;
      if (scan() || forceDirty) wasDirty.current = true;
      setIsDirty(wasDirty.current);
    }

    // Chờ 2 khung hình để hook của domain kịp đổ dữ liệu bản ghi vào form rồi mới ghi nhận giá trị ban đầu.
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        scan();
        isTracking = true;
        wasDirty.current = false;
        setIsDirty(false);
      });
    });

    function handleEdit(event: Event) {
      recompute((event.target as HTMLElement | null)?.isContentEditable === true);
    }

    // Thay đổi do nút bấm gây ra (vd. "Áp dụng vào form" của panel Công cụ, mở nhóm thu gọn) không bắn sự kiện input —
    // so lại sau mỗi cú bấm, chờ 2 khung hình để React kịp cập nhật giá trị vào ô nhập.
    let recheckFrame = 0;
    function handleClick() {
      cancelAnimationFrame(recheckFrame);
      recheckFrame = requestAnimationFrame(() => {
        recheckFrame = requestAnimationFrame(() => recompute());
      });
    }

    form.addEventListener("input", handleEdit);
    form.addEventListener("change", handleEdit);
    document.addEventListener("click", handleClick);
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      cancelAnimationFrame(recheckFrame);
      form.removeEventListener("input", handleEdit);
      form.removeEventListener("change", handleEdit);
      document.removeEventListener("click", handleClick);
    };
  }, [formRef, isReady]);

  // Rời trang khi còn thay đổi chưa lưu thì trình duyệt hỏi lại.
  useEffect(() => {
    if (!isDirty) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  return isDirty;
}
