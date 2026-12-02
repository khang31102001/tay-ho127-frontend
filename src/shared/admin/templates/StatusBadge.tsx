export type EntityStatus = "active" | "inactive";

/** Backend trả trạng thái dạng `isActive: boolean` — quy đổi về EntityStatus để hiển thị. */
export function statusFromIsActive(isActive: boolean): EntityStatus {
  return isActive ? "active" : "inactive";
}

type StatusBadgeProps = {
  status: EntityStatus;
  activeLabel?: string;
  inactiveLabel?: string;
};

/**
 * Badge trạng thái dùng chung cho mọi domain Admin có field status
 * (User, Role, ...). Không đoán field — domain tự map status của mình
 * về "active" | "inactive" trước khi truyền vào.
 */
export function StatusBadge({
  status,
  activeLabel = "Hoạt động",
  inactiveLabel = "Ngừng hoạt động",
}: StatusBadgeProps) {
  const isActive = status === "active";

  // Chấm màu + chữ, không khung: dòng nào cũng có badge thì khung viền làm cả bảng "ồn"; dòng ngừng hoạt động xám đi để tự lùi xuống.
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-admin-xs font-medium ${
        isActive ? "text-admin-text" : "text-admin-textSecondary"
      }`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${isActive ? "bg-admin-success" : "bg-admin-muted"}`}
      />
      {isActive ? activeLabel : inactiveLabel}
    </span>
  );
}
