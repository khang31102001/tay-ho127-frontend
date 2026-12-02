"use client";

import { useState } from "react";

import { StatusPopup } from "@/shared/components/StatusPopup";

import { updateOrderStatus } from "../services/order.service";
import { ORDER_STATUS_LABEL, type OrderStatus } from "../types/order-status";
import type { ManagedOrder } from "../types/order.types";

/** Chữ trên nút theo hành động (động từ), khác với tên trạng thái đích. */
const COMMAND_LABEL: Record<OrderStatus, string> = {
  pending: "Đặt lại chờ xác nhận",
  confirmed: "Xác nhận đơn",
  preparing: "Chuẩn bị",
  ready: "Sẵn sàng",
  delivering: "Giao hàng",
  completed: "Hoàn tất",
  cancelled: "Hủy đơn",
};

type OrderRowCommandsProps = {
  order: ManagedOrder;
  /** Tải lại danh sách sau khi đổi trạng thái thành công. */
  onChanged: () => Promise<void> | void;
};

/**
 * Nhóm nút trên thanh lệnh của danh sách đơn: chỉ các bước chuyển hợp lệ do Backend trả về (`nextStatuses`) cho đơn
 * đang chọn — đơn đã hoàn thành/hủy thì không có nút. Hủy đơn hỏi xác nhận; lỗi (vd. thiếu quyền) hiện popup.
 */
export function OrderRowCommands({ order, onChanged }: OrderRowCommandsProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [pendingCancel, setPendingCancel] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function transition(toStatus: OrderStatus) {
    setIsUpdating(true);
    try {
      await updateOrderStatus(order.id, toStatus);
      await onChanged();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Vui lòng thử lại.");
    } finally {
      setIsUpdating(false);
    }
  }

  if (order.nextStatuses.length === 0) {
    return <span className="px-2 text-admin-sm text-admin-muted">Đơn đã ở trạng thái cuối</span>;
  }

  return (
    <>
      {order.nextStatuses.map((status, index) => {
        const isCancel = status === "cancelled";
        const isPrimary = index === 0 && !isCancel;

        return (
          <button
            key={status}
            type="button"
            disabled={isUpdating}
            title={`Chuyển sang "${ORDER_STATUS_LABEL[status]}"`}
            onClick={() => (isCancel ? setPendingCancel(true) : transition(status))}
            className={`inline-flex h-7 items-center rounded-admin px-2.5 text-admin-sm font-semibold outline-none transition-colors duration-admin focus-visible:ring-2 focus-visible:ring-admin-focus disabled:cursor-not-allowed disabled:opacity-60 ${
              isPrimary
                ? "bg-admin-primary text-white hover:bg-admin-primaryHover"
                : isCancel
                  ? "text-admin-dangerText hover:bg-admin-danger/10"
                  : "text-admin-textSecondary hover:bg-admin-border"
            }`}
          >
            {COMMAND_LABEL[status]}
          </button>
        );
      })}

      <StatusPopup
        open={pendingCancel}
        status="warning"
        title={`Hủy đơn ${order.orderCode}?`}
        description="Đơn chưa thanh toán sẽ tự hủy thanh toán và hoàn lại lượt dùng mã giảm giá. Đơn đã thanh toán cần hoàn tiền thủ công ở màn Thanh toán."
        onOpenChange={setPendingCancel}
        actions={[
          { id: "keep", label: "Giữ đơn", variant: "secondary" },
          { id: "cancel-order", label: "Hủy đơn", variant: "danger", onClick: () => transition("cancelled") },
        ]}
      />

      <StatusPopup
        open={errorMessage !== null}
        status="error"
        title="Không thể đổi trạng thái đơn."
        description={errorMessage ?? undefined}
        onOpenChange={(open) => {
          if (!open) setErrorMessage(null);
        }}
        actions={[{ id: "close", label: "Đóng", variant: "secondary" }]}
      />
    </>
  );
}
