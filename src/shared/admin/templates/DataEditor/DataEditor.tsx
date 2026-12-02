"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";

import { StatusPopup } from "@/shared/components/StatusPopup";

import { adminButtonClassName } from "../formFieldClassName";

import { EditorToolsPanel } from "./EditorToolsPanel";
import { useDataEditor } from "./useDataEditor";
import { useFormDirty } from "./useFormDirty";

export type DataEditorProps = {
  title: string;
  backHref: string;
  /**
   * Field JSX do domain tự viết (composition) — DataEditor chỉ cung cấp chrome
   * (title, form, nút Lưu/Xóa, popup xác nhận/lỗi), không đoán shape field.
   */
  children: ReactNode;
  onSave: () => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
  onSaved?: () => void;
  onDeleted?: () => void;
  saveLabel?: string;
  isLoading?: boolean;
  /** Lỗi khi tải bản ghi cần sửa (vd. 404/403) — hiện thay cho form. */
  loadError?: string | null;
  deleteConfirmTitle?: string;
  deleteConfirmDescription?: string;
  /**
   * Nội dung panel "Công cụ" bên phải form (nên dùng EditorToolsSection cho từng nhóm): trạng thái, kế thừa dữ liệu từ
   * bản ghi khác... Panel mở/đóng được, nhớ theo trình duyệt. Không truyền = form chiếm hết chiều ngang như cũ.
   */
  tools?: ReactNode;
  /** Tiêu đề panel công cụ (mặc định "Công cụ"). */
  toolsTitle?: string;
  /** Hoàn tác các thay đổi chưa lưu về dữ liệu đã tải (domain tự reset state). Không truyền = không hiện nút "Hủy thay đổi". */
  onReset?: () => void;
};

/**
 * Template dùng chung cho mọi màn hình tạo/sửa/xóa (Editor) trong Admin Portal.
 */
export function DataEditor({
  title,
  backHref,
  children,
  onSave,
  onDelete,
  onSaved,
  onDeleted,
  saveLabel = "Lưu",
  isLoading = false,
  loadError = null,
  deleteConfirmTitle = "Xác nhận xóa?",
  deleteConfirmDescription = "Hành động này không thể hoàn tác.",
  tools,
  toolsTitle,
  onReset,
}: DataEditorProps) {
  const {
    isSaving,
    popup,
    setPopup,
    confirmDeleteOpen,
    deleteError,
    setDeleteError,
    requestDelete,
    closeDeletePopup,
    handleConfirmDelete,
    handleSubmit,
  } = useDataEditor({ onSave, onDelete, onSaved, onDeleted });

  const formRef = useRef<HTMLFormElement>(null);
  const isFormReady = !isLoading && !loadError;
  const isDirty = useFormDirty(formRef, isFormReady);

  // Ctrl/Cmd + S = Lưu (cùng đường với nút Lưu, nên vẫn qua kiểm tra bắt buộc của trình duyệt).
  useEffect(() => {
    if (!isFormReady) return;
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        formRef.current?.requestSubmit();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFormReady]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-admin-title font-bold text-admin-text">{title}</h1>

        <Link
          href={backHref}
          className="text-admin-sm font-semibold text-admin-primary transition-colors duration-admin hover:text-admin-primaryHover hover:underline"
        >
          ← Quay lại danh sách
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-4 rounded-admin border border-admin-border bg-admin-surface p-6 text-center text-admin-textSecondary">
          Đang tải dữ liệu...
        </div>
      ) : loadError ? (
        <div role="alert" className="mt-4 rounded-admin border border-admin-danger/40 bg-admin-danger/10 p-6 text-center text-admin-base font-medium text-admin-dangerText">
          {loadError}
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-4">
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="min-w-0 flex-1 space-y-4 rounded-admin border border-admin-border bg-admin-surface p-6 pb-0"
          >
            {children}

            {/* Thanh lưu dính đáy (trên footer hệ thống): Lưu luôn thấy dù form dài; có thay đổi thì đổi sang nền đậm. */}
            <div
              className={`sticky bottom-7 z-20 -mx-6 flex flex-wrap items-center gap-3 rounded-b-admin border-t px-6 py-3 transition-colors duration-admin ${
                isDirty
                  ? "border-admin-primary bg-admin-primary text-white"
                  : "border-admin-border bg-admin-surface text-admin-textSecondary"
              }`}
            >
              {onDelete && (
                <button
                  type="button"
                  onClick={requestDelete}
                  className={`text-admin-sm font-semibold hover:underline ${isDirty ? "text-red-300" : "text-admin-danger"}`}
                >
                  Xóa
                </button>
              )}

              <span aria-live="polite" className="ml-auto flex items-center gap-2 text-admin-sm">
                {isDirty && (
                  <>
                    <span aria-hidden="true" className="size-2 rounded-full bg-amber-400" />
                    <span className="font-medium">Có thay đổi chưa lưu</span>
                    <span className="hidden text-white/60 sm:inline">Ctrl S để lưu nhanh</span>
                  </>
                )}
              </span>

              {isDirty && onReset && (
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex h-admin-control items-center rounded-admin border border-white/30 px-3 text-admin-base font-semibold text-white outline-none transition-colors duration-admin hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-admin-focus"
                >
                  Hủy thay đổi
                </button>
              )}

              <button
                type="submit"
                disabled={isSaving}
                className={
                  isDirty
                    ? "inline-flex h-admin-control items-center rounded-admin bg-white px-6 text-admin-base font-semibold text-admin-text outline-none transition-colors duration-admin hover:bg-admin-subtle focus-visible:ring-2 focus-visible:ring-admin-focus disabled:cursor-not-allowed disabled:opacity-60"
                    : `${adminButtonClassName.primary} px-6`
                }
              >
                {isSaving ? "Đang lưu..." : saveLabel}
              </button>
            </div>
          </form>

          {tools && <EditorToolsPanel title={toolsTitle}>{tools}</EditorToolsPanel>}
        </div>
      )}

      <StatusPopup
        open={confirmDeleteOpen}
        status={deleteError ? "error" : "warning"}
        title={deleteError ? "Không thể xóa." : deleteConfirmTitle}
        description={deleteError ?? deleteConfirmDescription}
        onOpenChange={(open) => {
          if (!open) {
            closeDeletePopup();
          }
        }}
        actions={
          deleteError
            ? [{ id: "close", label: "Đóng", variant: "secondary" }]
            : [
                { id: "cancel", label: "Hủy", variant: "secondary" },
                {
                  id: "confirm",
                  label: "Xóa",
                  variant: "danger",
                  onClick: handleConfirmDelete,
                },
              ]
        }
        onActionError={(error) => {
          setDeleteError(error instanceof Error ? error.message : "Vui lòng thử lại.");
        }}
      />

      <StatusPopup
        open={popup.open}
        status={popup.status}
        title={popup.title}
        description={popup.description}
        onOpenChange={(open) => setPopup((previous) => ({ ...previous, open }))}
        actions={[{ id: "close", label: "Đóng", variant: "secondary" }]}
      />
    </div>
  );
}
