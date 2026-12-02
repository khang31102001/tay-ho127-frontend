"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Gom giá trị của mọi ô nhập "thường" trong form thành 1 chuỗi để so sánh trước/sau. */
function serializeForm(form: HTMLFormElement) {
  const values: Array<string | boolean> = [];
  for (const element of Array.from(form.elements)) {
    if (element instanceof HTMLInputElement) {
      if (element.type === "file" || element.type === "button" || element.type === "submit") continue;
      values.push(element.type === "checkbox" || element.type === "radio" ? element.checked : element.value);
    } else if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
      values.push(element.value);
    }
  }
  return JSON.stringify(values);
}

/**
 * Phát hiện "form có thay đổi chưa lưu" mà không cần domain khai báo gì: chụp giá trị các ô nhập khi form tải xong,
 * so lại mỗi lần người dùng nhập/chọn. Ô soạn thảo rich text (contentEditable) không có giá trị trong DOM form nên
 * mọi lần gõ vào đó được tính là có thay đổi.
 *
 * Giới hạn: thay đổi không làm đổi giá trị ô nhập nào (vd. chọn ảnh bằng nút trong thư viện media) không bắt được —
 * vì vậy nút Lưu luôn dùng được; trạng thái "có thay đổi" chỉ là gợi ý, không phải điều kiện để lưu.
 */
export function useFormDirty(formRef: RefObject<HTMLFormElement | null>, isReady: boolean) {
  const [isDirty, setIsDirty] = useState(false);
  const baseline = useRef<string | null>(null);

  useEffect(() => {
    const form = formRef.current;
    if (!isReady || !form) return;

    // Chờ 2 khung hình để hook của domain kịp đổ dữ liệu bản ghi vào form rồi mới chụp mốc so sánh.
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        baseline.current = serializeForm(form);
        setIsDirty(false);
      });
    });

    // Gõ vào rich text (không có giá trị trong DOM form) thì coi là đã có thay đổi và giữ nguyên như vậy.
    let hasRichTextEdit = false;

    function recompute() {
      if (baseline.current === null) return;
      setIsDirty(hasRichTextEdit || serializeForm(form as HTMLFormElement) !== baseline.current);
    }

    function handleEdit(event: Event) {
      if ((event.target as HTMLElement | null)?.isContentEditable) hasRichTextEdit = true;
      recompute();
    }

    // Thay đổi do nút bấm gây ra (vd. "Áp dụng vào form" của panel Công cụ) không bắn sự kiện input — so lại sau mỗi cú bấm,
    // chờ 2 khung hình để React kịp cập nhật giá trị vào ô nhập.
    let recheckFrame = 0;
    function handleClick() {
      cancelAnimationFrame(recheckFrame);
      recheckFrame = requestAnimationFrame(() => {
        recheckFrame = requestAnimationFrame(recompute);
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
      baseline.current = null;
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
