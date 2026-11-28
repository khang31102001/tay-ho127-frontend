// SERVER-ONLY (next/cache) — không re-export qua barrel "@/core" vì barrel đó được import cả ở trình duyệt.
import { revalidateTag } from "next/cache";

import { PUBLIC_CONTENT_CACHE_TAG, PUBLIC_MEDIA_CACHE_TAG } from "./cache-tags";

/** Đường dẫn Backend (không có tiền tố /api/v1) → tag cần làm mới khi Admin ghi thành công vào đó. */
function tagsForBackendPath(path: string): string[] {
  const pathname = path.split("?")[0].toLowerCase();

  if (pathname.startsWith("/content/")) {
    return [PUBLIC_CONTENT_CACHE_TAG];
  }

  if (pathname.startsWith("/media")) {
    return [PUBLIC_MEDIA_CACHE_TAG];
  }

  return [];
}

/**
 * Gọi sau khi Admin ghi (POST/PUT/PATCH/DELETE) thành công qua BFF: làm mới cache Site của nhóm dữ liệu tương ứng
 * (trang, section, banner, bài viết → "public-content"; media → "public-media"). Lỗi ở đây không được làm hỏng request
 * Admin — tệ nhất Site chờ hết 60 giây như trước.
 */
export function revalidatePublicCacheForBackendWrite(method: string, path: string, status: number): void {
  if (method === "GET" || method === "HEAD" || status < 200 || status >= 300) {
    return;
  }

  for (const tag of tagsForBackendPath(path)) {
    try {
      revalidateTag(tag);
    } catch (error) {
      console.error(`Không làm mới được cache Site (tag ${tag}):`, error);
    }
  }
}
