/** Trả mảng mới với phần tử ở `fromIndex` được chuyển tới `toIndex` (các phần tử khác tự dồn). */
export function moveItem<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || fromIndex >= items.length) return [...items];

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(Math.min(Math.max(toIndex, 0), next.length), 0, moved);
  return next;
}

/** Hai danh sách id có cùng thứ tự hay không. */
export function isSameOrder(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}
