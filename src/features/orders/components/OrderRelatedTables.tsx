import type { ReactNode } from "react";

import { MoneyDisplay } from "@/shared/components/MoneyDisplay";

import { ORDER_STATUS_LABEL } from "../types/order-status";
import type { ManagedOrder } from "../types/order.types";
import { PaymentStatusBadge } from "./PaymentStatusBadge";

/**
 * Các bảng liên quan của MỘT đơn, hiện ngay dưới danh sách đơn (DataExplorer `detail`). Chỉ đọc, gọn: xem nhanh
 * món/thanh toán/giao hàng/lịch sử mà không phải mở trang chi tiết (trang đó vẫn còn qua nút Sửa).
 */

const headClassName = "bg-admin-tableHeader px-3 py-2 text-left text-admin-xs font-medium text-admin-textSecondary";
const cellClassName = "border-t border-admin-border px-3 py-2";

function MiniTable({ head, children, footer }: { head: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <>
      <table className="w-full min-w-[480px] border-collapse">
        <thead>
          <tr>{head}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
      {footer}
    </>
  );
}

export function OrderItemsRelatedTable({ order }: { order: ManagedOrder }) {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <MiniTable
      head={
        <>
          <th className={headClassName}>Món</th>
          <th className={`${headClassName} text-right`}>SL</th>
          <th className={`${headClassName} text-right`}>Đơn giá</th>
          <th className={`${headClassName} text-right`}>Thành tiền</th>
          <th className={headClassName}>Ghi chú</th>
        </>
      }
      footer={
        // Tổng kết ngay dưới lưới: số dòng bên trái, các khoản tiền bên phải.
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-admin-border bg-admin-bg px-3 py-2 text-admin-xs text-admin-textSecondary">
          <span>
            {order.items.length} món · {itemCount} phần
          </span>
          <span className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-1">
            <span>
              Tạm tính <MoneyDisplay value={order.subtotal} />
            </span>
            <span>
              Phí giao <MoneyDisplay value={order.deliveryFee} />
            </span>
            <span>
              Giảm giá <MoneyDisplay value={order.discount + order.shippingDiscount} />
            </span>
            <span className="text-admin-sm font-semibold text-admin-text">
              Thành tiền <MoneyDisplay value={order.totalAmount} />
            </span>
          </span>
        </div>
      }
    >
      {order.items.map((item, index) => (
        <tr key={`${item.productId}-${index}`}>
          <td className={cellClassName}>
            <span className="font-medium">{item.productName}</span>
            {item.modifiers && item.modifiers.length > 0 && (
              <span className="ml-2 text-admin-xs text-admin-textSecondary">
                {item.modifiers.map((modifier) => modifier.optionLabel).join(", ")}
              </span>
            )}
          </td>
          <td className={`${cellClassName} text-right tabular-nums`}>{item.quantity}</td>
          <td className={`${cellClassName} text-right tabular-nums`}>
            <MoneyDisplay value={item.unitPrice} />
          </td>
          <td className={`${cellClassName} text-right tabular-nums`}>
            <MoneyDisplay value={item.lineTotal} />
          </td>
          <td className={`${cellClassName} text-admin-textSecondary`}>{item.note ?? "—"}</td>
        </tr>
      ))}
    </MiniTable>
  );
}

export function OrderPaymentRelatedTable({ order }: { order: ManagedOrder }) {
  return (
    <MiniTable
      head={
        <>
          <th className={headClassName}>Phương thức</th>
          <th className={headClassName}>Trạng thái</th>
          <th className={`${headClassName} text-right`}>Số tiền</th>
        </>
      }
    >
      <tr>
        <td className={cellClassName}>{order.paymentMethodLabel}</td>
        <td className={cellClassName}>
          <PaymentStatusBadge status={order.paymentStatus} />
        </td>
        <td className={`${cellClassName} text-right tabular-nums`}>
          <MoneyDisplay value={order.totalAmount} />
        </td>
      </tr>
    </MiniTable>
  );
}

export function OrderDeliveryRelatedTable({ order }: { order: ManagedOrder }) {
  return (
    <MiniTable
      head={
        <>
          <th className={headClassName}>Hình thức</th>
          <th className={headClassName}>Địa chỉ</th>
          <th className={headClassName}>Người nhận</th>
        </>
      }
    >
      <tr>
        <td className={cellClassName}>{order.deliveryMethodLabel}</td>
        <td className={cellClassName}>{order.isPickup ? "Khách tự đến lấy" : order.deliveryAddressSnapshot || "—"}</td>
        <td className={cellClassName}>
          {order.customerName} · {order.phone}
        </td>
      </tr>
    </MiniTable>
  );
}

export function OrderHistoryRelatedTable({ order }: { order: ManagedOrder }) {
  return (
    <MiniTable
      head={
        <>
          <th className={headClassName}>Thời điểm</th>
          <th className={headClassName}>Sự kiện</th>
          <th className={headClassName}>Người thực hiện</th>
          <th className={headClassName}>Ghi chú</th>
        </>
      }
    >
      {order.statusHistory.map((entry, index) => (
        <tr key={`${entry.changedAt}-${index}`}>
          <td className={`${cellClassName} whitespace-nowrap`}>{new Date(entry.changedAt).toLocaleString("vi-VN")}</td>
          <td className={cellClassName}>
            {entry.fromStatus ? `${ORDER_STATUS_LABEL[entry.fromStatus]} → ` : "Tạo đơn: "}
            {ORDER_STATUS_LABEL[entry.toStatus]}
          </td>
          <td className={cellClassName}>{entry.changedBy}</td>
          <td className={`${cellClassName} text-admin-textSecondary`}>{entry.note ?? "—"}</td>
        </tr>
      ))}
    </MiniTable>
  );
}
