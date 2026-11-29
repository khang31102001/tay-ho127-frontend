import Link from "next/link";
import { ChevronLeft, Star } from "lucide-react";

import { Container } from "@/shared/ui/Container";
import { Reveal } from "@/shared/components/Reveal";
import { formatCurrency } from "@/core/utils/format-currency";
import { sanitizeHtml } from "@/core/security/sanitize";
import { RICH_TEXT_CONTENT_CLASS } from "@/shared/ui/rich-text-content";
import type { ProductDetailData } from "../services/menu.service";
import { CATEGORY_BADGE_CLASS } from "../constants/category-badge";
import { ProductActions } from "./ProductActions";
import { ProductBadge } from "./ProductBadge";
import { ProductGallery } from "./ProductGallery";
import { RelatedProducts } from "./RelatedProducts";

type ProductDetailProps = {
  data: ProductDetailData;
};

export function ProductDetail({ data }: ProductDetailProps) {
  const { product, relatedProducts } = data;
  const filledStars = Math.round(product.rating);

  return (
    <section className="section-padding">
      <Container>
        {/* Breadcrumb / quay lại thực đơn */}
        <Link
          href="/thuc-don"
          className="focus-ring inline-flex items-center gap-1.5 rounded-full text-sm font-bold text-brand-green transition hover:opacity-80"
        >
          <ChevronLeft size={18} />
          Quay lại Thực đơn
        </Link>

        <Reveal type="fade-up" className="mt-6">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            {/* Ảnh sản phẩm */}
            <ProductGallery
              images={product.images}
              alt={product.name}
              badge={
                <span
                  className={`absolute left-4 top-4 z-10 rounded px-3 py-1 text-xs font-black text-white ${
                    CATEGORY_BADGE_CLASS[product.category] ?? "bg-brand-red"
                  }`}
                >
                  {product.category}
                </span>
              }
            />

            {/* Thông tin + hành động */}
            <div className="flex flex-col">
              {product.badge && (
                <ProductBadge
                  label={product.badge}
                  color={product.badgeColor}
                  className="mb-3 w-fit rounded-full px-3 py-1.5 text-[11px] uppercase tracking-wide"
                />
              )}

              <h1 className="heading-1 text-brand-ink">{product.name}</h1>

              <div className="mt-3 flex items-center gap-2 text-[#1f1f1f]">
                <span className="flex items-center gap-[1px]">
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      className={index < filledStars ? "text-brand-red" : "text-gray-300"}
                      size={18}
                      fill="currentColor"
                      strokeWidth={0}
                    />
                  ))}
                </span>
                <span className="text-sm text-brand-muted">
                  ({product.ratingCount}) đánh giá
                </span>
              </div>

              <div className="mt-5 flex items-baseline gap-3">
                <span className="text-[32px] font-black text-brand-ink">
                  {formatCurrency(product.price)}
                </span>
                {product.oldPrice && (
                  <span className="text-base text-[#8a8a8a] line-through">
                    {formatCurrency(product.oldPrice)}
                  </span>
                )}
              </div>

              {product.description && (
                <p className="body-lead mt-5">{product.description}</p>
              )}

              <div className="mt-8 border-t border-brand-line pt-6">
                <ProductActions product={product} />
              </div>
            </div>
          </div>
        </Reveal>

        {product.content && (
          <section className="mt-14">
            <h2 className="heading-3 text-brand-green">Mô tả chi tiết</h2>
            <div
              className={`${RICH_TEXT_CONTENT_CLASS} mt-6`}
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(product.content) }}
            />
          </section>
        )}

        <RelatedProducts items={relatedProducts} />
      </Container>
    </section>
  );
}
