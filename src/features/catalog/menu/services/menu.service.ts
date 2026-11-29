/**
 * Import thẳng type của từng feature Catalog thay vì qua index.ts (barrel) —
 * index.ts của các feature Admin còn re-export cả component "use client"
 * (Explorer/Editor). Vì đây là code chạy trong Server Component của Site
 * (trang chủ, /thuc-don), import qua barrel sẽ kéo theo toàn bộ UI Admin
 * (DataExplorer/DataEditor + các Editor/Explorer) vào bundle JS công khai —
 * đã đo được ~18kB gzip dư ra trên cả 2 trang.
 */
import { getPublicProductContent, loadPublicCatalog } from "@/features/catalog/public";
import type { ManagedMenu } from "@/features/catalog/menus/types/menu.types";
import type { ManagedMenuProduct } from "@/features/catalog/menu-products/types/menu-product.types";
import type { ManagedProduct } from "@/features/catalog/products/types/product.types";
import type { ManagedCategory } from "@/features/catalog/categories/types/category.types";
import { listMedia } from "@/features/media/services/public-media.service";
import { isNextImageCompatibleUrl } from "@/core/config/image-hosts";
import type { ManagedMedia } from "@/features/media/types/media.types";
import type { ManagedModifierGroup } from "@/features/catalog/modifier-groups/types/modifier-group.types";

import { resolveMenuCategoryBucket } from "../constants/category-badge";
import type {
  Category,
  Menu,
  MenuGroup,
  MenuResponse,
  MenuSectionData,
  Product,
  ProductDetail,
  SubCategory,
  UiProduct,
} from "../types/menu.types";

/**
 * 3 thực đơn bán (SalesMenu, Backend Catalog) chi phối Customer Site, tra theo
 * `code` (Admin → Catalog → Thực đơn; code không đổi được sau khi tạo):
 * /thuc-don, carousel "Món yêu thích" ở trang chủ, "Gợi ý thêm món" ở giỏ hàng.
 * Dữ liệu là snapshot catalog đang bán (features/catalog-public) — thực đơn
 * ngừng hoạt động hoặc món ngừng bán/hết hàng không có trong snapshot.
 */
const SITE_MAIN_MENU_CODE = "thuc-don-chinh";
const SITE_FAVORITES_MENU_CODE = "mon-yeu-thich";
const SITE_CROSS_SELL_MENU_CODE = "goi-y-them";
const DEFAULT_PRODUCT_IMAGE = "/images/banh-cuon-dish.jpg";
const RELATED_PRODUCTS_LIMIT = 4;

interface CatalogSnapshot {
  menus: ManagedMenu[];
  menuProducts: ManagedMenuProduct[];
  productById: Map<string, ManagedProduct>;
  categoryById: Map<string, ManagedCategory>;
  mediaById: Map<string, ManagedMedia>;
  modifierGroups: ManagedModifierGroup[];
}

async function loadCatalogSnapshot(): Promise<CatalogSnapshot> {
  const [catalog, media] = await Promise.all([loadPublicCatalog(), listMedia()]);

  return {
    menus: catalog.menus,
    menuProducts: catalog.menuProducts,
    productById: new Map(catalog.products.map((product) => [product.id, product])),
    categoryById: new Map(catalog.categories.map((category) => [category.id, category])),
    mediaById: new Map(media.map((item) => [item.id, item])),
    modifierGroups: catalog.modifierGroups,
  };
}

/** Các dòng Menu-SP còn hàng của thực đơn có `code`, đúng thứ tự hiển thị. */
function listMenuRows(menu: ManagedMenu | undefined, menuProducts: ManagedMenuProduct[]): ManagedMenuProduct[] {
  if (!menu) {
    return [];
  }

  return menuProducts
    .filter((row) => row.menuId === menu.id && row.isAvailable)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Ảnh đại diện (card, giỏ hàng): chưa có thì dùng ảnh mặc định của FE — không lấy ảnh trong danh sách ảnh. */
function resolveThumbnailUrl(product: ManagedProduct, mediaById: Map<string, ManagedMedia>): string | undefined {
  // media đó không có trong danh sách public (quá 200 dòng) thì dùng URL Backend trả kèm.
  const thumbnail = product.thumbnailMediaId ? mediaById.get(product.thumbnailMediaId) : undefined;
  if (thumbnail) return thumbnail.url;
  if (product.thumbnailUrl && isNextImageCompatibleUrl(product.thumbnailUrl)) return product.thumbnailUrl;
  return undefined;
}

function resolveProductImage(product: ManagedProduct, mediaById: Map<string, ManagedMedia>): string {
  return resolveThumbnailUrl(product, mediaById) ?? DEFAULT_PRODUCT_IMAGE;
}

/**
 * Danh sách ảnh trang chi tiết, đúng thứ tự `mediaIds` (key không tra được thì bỏ).
 * >= 2 ảnh → gallery; ít hơn → 1 ảnh: ảnh đại diện, rồi ảnh duy nhất trong danh sách, rồi ảnh mặc định.
 */
function resolveProductGallery(product: ManagedProduct, mediaById: Map<string, ManagedMedia>): string[] {
  const listed = product.mediaIds
    .map((mediaId) => mediaById.get(mediaId)?.url)
    .filter((url): url is string => Boolean(url));

  if (listed.length >= 2) {
    return listed;
  }

  return [resolveThumbnailUrl(product, mediaById) ?? listed[0] ?? DEFAULT_PRODUCT_IMAGE];
}

/**
 * Giá hiển thị của một món trong thực đơn. Có "Giá riêng" thấp hơn giá gốc →
 * bán theo giá riêng, giá gốc thành giá gạch (oldPrice). Giá riêng bằng/cao hơn
 * giá gốc → chỉ hiện giá riêng. Không có giá riêng → giá gốc + "giá cũ" của sản phẩm.
 * Giá gạch chỉ giữ khi thực sự cao hơn giá bán. Giỏ hàng dùng `price` (giá riêng).
 */
function resolveMenuPrice(
  priceOverride: number | undefined,
  product: ManagedProduct,
): { price: number; oldPrice?: number } {
  const price = priceOverride ?? product.price;
  if (priceOverride !== undefined) {
    return { price, oldPrice: priceOverride < product.price ? product.price : undefined };
  }
  const oldPrice = product.oldPrice;
  return { price, oldPrice: oldPrice !== undefined && oldPrice > price ? oldPrice : undefined };
}

/** Sản phẩm mà danh mục đã bị xóa (categoryId rỗng) được gom vào nhóm này trên Site. */
const UNCATEGORIZED_NAME = "Chưa phân loại";

/** Đi ngược categoryId (subCategory lá) lên category (giữa) để lấy tên dùng cho bộ lọc/badge. */
function resolveParentCategory(
  categoryId: string | undefined,
  categoryById: Map<string, ManagedCategory>,
): ManagedCategory | undefined {
  const leaf = categoryId ? categoryById.get(categoryId) : undefined;
  if (!leaf?.parentId) {
    return leaf;
  }

  return categoryById.get(leaf.parentId) ?? leaf;
}

/**
 * Dựng lại cây `groups → categories → subCategories → products` từ Catalog
 * (Menu → MenuProduct → Product → Category), giữ đúng shape MenuResponse cũ
 * để MenuGrid/useMenuGrid/ProductCard không cần đổi.
 */
type MutableSubCategory = Omit<SubCategory, "products"> & { products: Product[] };
type MutableCategory = Omit<Category, "subCategories"> & { subCategories: MutableSubCategory[] };
type MutableGroup = Omit<MenuGroup, "categories"> & { categories: MutableCategory[] };

export async function fetchMenu(): Promise<MenuResponse> {
  const { menus, menuProducts, productById, categoryById, mediaById } = await loadCatalogSnapshot();

  const siteMenu = menus.find((menu) => menu.code === SITE_MAIN_MENU_CODE);
  const linkedRows = listMenuRows(siteMenu, menuProducts);

  const groupNodes = new Map<string, MutableGroup>();

  linkedRows.forEach((row) => {
    const managedProduct = productById.get(row.productId);
    if (!managedProduct) {
      return;
    }

    const subCategory = categoryById.get(managedProduct.categoryId);
    const category = resolveParentCategory(managedProduct.categoryId, categoryById);
    const group = category?.parentId ? categoryById.get(category.parentId) : undefined;

    const groupKey = group?.id ?? "unknown-group";
    let groupNode = groupNodes.get(groupKey);
    if (!groupNode) {
      groupNode = { name: group?.name, sortOrder: group?.sortOrder, categories: [] };
      groupNodes.set(groupKey, groupNode);
    }

    const categoryKey = category?.id ?? "unknown-category";
    let categoryNode = groupNode.categories.find((node) => node.id === categoryKey);
    if (!categoryNode) {
      categoryNode = {
        id: categoryKey,
        name: category?.name ?? UNCATEGORIZED_NAME,
        sortOrder: category?.sortOrder,
        subCategories: [],
      };
      groupNode.categories.push(categoryNode);
    }

    const subCategoryKey = subCategory?.id ?? "unknown-subcategory";
    let subCategoryNode = categoryNode.subCategories.find((node) => node.id === subCategoryKey);
    if (!subCategoryNode) {
      subCategoryNode = {
        id: subCategoryKey,
        name: subCategory?.name ?? UNCATEGORIZED_NAME,
        sortOrder: subCategory?.sortOrder,
        products: [],
      };
      categoryNode.subCategories.push(subCategoryNode);
    }

    subCategoryNode.products.push({
      id: managedProduct.id,
      slug: managedProduct.slug,
      name: { vi: managedProduct.name },
      productType: managedProduct.badge,
      price: { amount: row.priceOverride ?? managedProduct.price },
      imageUrl: resolveProductImage(managedProduct, mediaById),
      isActive: managedProduct.status === "active",
      sortOrder: row.sortOrder,
    });
  });

  const menu: Menu = {
    id: siteMenu?.id ?? SITE_MAIN_MENU_CODE,
    code: siteMenu?.code,
    name: siteMenu?.name ?? "Thực đơn",
    groups: Array.from(groupNodes.values()),
    isActive: siteMenu?.status === "active",
  };

  return {
    success: true,
    statusCode: 200,
    message: "Lấy thực đơn thành công",
    data: { menu },
  };
}

/**
 * Các section của /thuc-don: MỌI thực đơn đang hoạt động do Admin quản lý
 * (Catalog → Thực đơn), theo thứ tự Backend trả về — không code cứng theo `code`.
 * Thực đơn không còn món nào bán được thì bị bỏ. Mỗi món mang danh mục cấp 2
 * để cột bên trái lọc; thứ tự món theo "Thứ tự" Menu-SP của Admin.
 */
export async function fetchMenuSections(): Promise<MenuSectionData[]> {
  const { menus, menuProducts, productById, categoryById, mediaById } = await loadCatalogSnapshot();

  const sections: MenuSectionData[] = [];

  menus
    .filter((menu) => menu.status === "active")
    .forEach((menu) => {
      const items: UiProduct[] = [];

      listMenuRows(menu, menuProducts).forEach((row) => {
        const managedProduct = productById.get(row.productId);
        if (!managedProduct || managedProduct.status !== "active") {
          return;
        }

        const category = resolveParentCategory(managedProduct.categoryId, categoryById);

        items.push({
          id: items.length + 1,
          productId: managedProduct.id,
          slug: managedProduct.slug,
          name: managedProduct.name,
          category: resolveMenuCategoryBucket(category?.name ?? ""),
          ...resolveMenuPrice(row.priceOverride, managedProduct),
          badge: managedProduct.badge,
          badgeColor: managedProduct.badgeColor,
          rating: managedProduct.rating ?? 0,
          ratingCount: managedProduct.ratingCount ?? 0,
          image: resolveProductImage(managedProduct, mediaById),
          description: managedProduct.description,
          categoryId: category?.id ?? "unknown-category",
          categoryName: category?.name ?? UNCATEGORIZED_NAME,
        });
      });

      if (items.length > 0) {
        sections.push({ id: menu.id, code: menu.code, name: menu.name, items });
      }
    });

  return sections;
}

/** Danh sách phẳng cho carousel "Món yêu thích" ở trang chủ. */
export async function fetchFeaturedMenu(): Promise<UiProduct[]> {
  const { menus, menuProducts, productById, categoryById, mediaById } = await loadCatalogSnapshot();

  const favoritesMenu = menus.find((menu) => menu.code === SITE_FAVORITES_MENU_CODE);
  const linkedRows = listMenuRows(favoritesMenu, menuProducts);

  const items: UiProduct[] = [];

  linkedRows.forEach((row) => {
    const managedProduct = productById.get(row.productId);
    if (!managedProduct) {
      return;
    }

    const category = resolveParentCategory(managedProduct.categoryId, categoryById);

    items.push({
      id: items.length + 1,
      productId: managedProduct.id,
      slug: managedProduct.slug,
      name: managedProduct.name,
      category: resolveMenuCategoryBucket(category?.name ?? ""),
      ...resolveMenuPrice(row.priceOverride, managedProduct),
      badge: managedProduct.badge,
      badgeColor: managedProduct.badgeColor,
      rating: managedProduct.rating ?? 0,
      ratingCount: managedProduct.ratingCount ?? 0,
      image: resolveProductImage(managedProduct, mediaById),
      description: managedProduct.description,
    });
  });

  return items;
}

/**
 * Danh sách gợi ý "Có thể bạn muốn dùng thêm" cho Cart Page — đọc từ Menu
 * có code "goi-y-them" (Admin quản lý qua Catalog → Thực đơn / Liên kết
 * Menu-SP, y hệt cách "mon-yeu-thich" chi phối carousel trang chủ). KHÔNG hard-code
 * danh sách sản phẩm trong UI.
 */
export async function fetchCrossSellProducts(): Promise<UiProduct[]> {
  const { menus, menuProducts, productById, categoryById, mediaById } = await loadCatalogSnapshot();

  const crossSellMenu = menus.find((menu) => menu.code === SITE_CROSS_SELL_MENU_CODE);
  const linkedRows = listMenuRows(crossSellMenu, menuProducts);

  const items: UiProduct[] = [];

  linkedRows.forEach((row) => {
    const managedProduct = productById.get(row.productId);
    if (!managedProduct || managedProduct.status !== "active") {
      return;
    }

    const category = resolveParentCategory(managedProduct.categoryId, categoryById);

    items.push({
      id: items.length + 1,
      productId: managedProduct.id,
      slug: managedProduct.slug,
      name: managedProduct.name,
      category: resolveMenuCategoryBucket(category?.name ?? ""),
      ...resolveMenuPrice(row.priceOverride, managedProduct),
      badge: managedProduct.badge,
      badgeColor: managedProduct.badgeColor,
      rating: managedProduct.rating ?? 0,
      ratingCount: managedProduct.ratingCount ?? 0,
      image: resolveProductImage(managedProduct, mediaById),
      description: managedProduct.description,
    });
  });

  return items;
}

export interface ProductDetailData {
  product: ProductDetail;
  relatedProducts: UiProduct[];
}

/**
 * Chi tiết 1 sản phẩm cho trang `/thuc-don/[slug]` + danh sách sản phẩm liên
 * quan (cùng danh mục cha, cùng nằm trong menu chính của site). `slug` là
 * `ManagedProduct.slug` do Backend cấp (xem `Product.slug` trong `fetchMenu`)
 * — trả về null nếu sản phẩm không tồn tại, ngừng bán, hoặc không thuộc thực
 * đơn site.
 */
export async function getProductDetail(slug: string): Promise<ProductDetailData | null> {
  const { menus, menuProducts, productById, categoryById, mediaById, modifierGroups: allModifierGroups } =
    await loadCatalogSnapshot();

  const managedProduct = Array.from(productById.values()).find((product) => product.slug === slug);

  if (!managedProduct || managedProduct.status !== "active") {
    return null;
  }

  // /thuc-don hiện mọi thực đơn đang hoạt động nên món thuộc thực đơn nào cũng
  // có trang chi tiết; ưu tiên thực đơn chính để món liên quan giữ như trước.
  const candidateMenus = menus
    .filter((menu) => menu.status === "active")
    .sort((a, b) => Number(b.code === SITE_MAIN_MENU_CODE) - Number(a.code === SITE_MAIN_MENU_CODE));

  let siteMenuRows: ManagedMenuProduct[] = [];
  let currentRow: ManagedMenuProduct | undefined;

  for (const menu of candidateMenus) {
    const rows = listMenuRows(menu, menuProducts);
    const found = rows.find((row) => row.productId === managedProduct.id);
    if (found) {
      siteMenuRows = rows;
      currentRow = found;
      break;
    }
  }

  if (!currentRow) {
    return null;
  }

  const category = resolveParentCategory(managedProduct.categoryId, categoryById);
  const categoryBucket = resolveMenuCategoryBucket(category?.name ?? "");
  // Giữ đúng thứ tự nhóm tùy chọn Admin đã sắp trên sản phẩm.
  const modifierGroups = managedProduct.modifierGroupIds
    .map((groupId) => allModifierGroups.find((group) => group.id === groupId))
    .filter((group): group is ManagedModifierGroup => group !== undefined);
  const content = await getPublicProductContent(managedProduct.slug);

  const product: ProductDetail = {
    id: managedProduct.id,
    slug: managedProduct.slug,
    name: managedProduct.name,
    category: categoryBucket,
    ...resolveMenuPrice(currentRow.priceOverride, managedProduct),
    badge: managedProduct.badge,
    badgeColor: managedProduct.badgeColor,
    rating: managedProduct.rating ?? 0,
    ratingCount: managedProduct.ratingCount ?? 0,
    image: resolveProductImage(managedProduct, mediaById),
    images: resolveProductGallery(managedProduct, mediaById),
    description: managedProduct.description,
    content,
    modifierGroups,
  };

  const relatedProducts: UiProduct[] = [];

  for (const row of siteMenuRows) {
    if (relatedProducts.length >= RELATED_PRODUCTS_LIMIT) {
      break;
    }

    if (row.productId === managedProduct.id) {
      continue;
    }

    const candidate = productById.get(row.productId);
    if (!candidate) {
      continue;
    }

    const candidateCategory = resolveParentCategory(candidate.categoryId, categoryById);
    if ((candidateCategory?.id ?? "unknown-category") !== (category?.id ?? "unknown-category")) {
      continue;
    }

    relatedProducts.push({
      id: relatedProducts.length + 1,
      productId: candidate.id,
      slug: candidate.slug,
      name: candidate.name,
      category: categoryBucket,
      ...resolveMenuPrice(row.priceOverride, candidate),
      badge: candidate.badge,
      badgeColor: candidate.badgeColor,
      rating: candidate.rating ?? 0,
      ratingCount: candidate.ratingCount ?? 0,
      image: resolveProductImage(candidate, mediaById),
      description: candidate.description,
    });
  }

  return { product, relatedProducts };
}
