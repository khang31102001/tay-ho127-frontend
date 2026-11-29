/** Hiển thị giá VND: "15.500 ₫"; giá có số lẻ (Backend lưu tối đa 2 số lẻ) hiện đúng phần lẻ: "15.500,5 ₫". */
export const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 2
  }).format(value);
