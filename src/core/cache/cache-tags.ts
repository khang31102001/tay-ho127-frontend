/**
 * Tag cache cho dữ liệu công khai mà Site đọc từ Backend (fetch `next: { revalidate, tags }`). File thuần hằng số —
 * import được ở cả server lẫn trình duyệt (service media/page dùng ở cả hai phía). Làm mới tag: ./public-cache.ts.
 */
export const PUBLIC_CONTENT_CACHE_TAG = "public-content";
export const PUBLIC_MEDIA_CACHE_TAG = "public-media";
