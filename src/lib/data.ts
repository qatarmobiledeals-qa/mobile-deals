import { createPublicClient } from "@/lib/supabase/server";
import { Banner, Brand, Category, Product, RewardProduct, SiteSettings } from "@/types/database";
import { DEFAULT_LOYALTY_SETTINGS } from "./loyalty";
import {
  buildProductSearchOrFilter,
  formatPostgrestIlikePattern,
  sanitizeSearchQuery,
} from "./search-sanitizer";

export {
  buildProductSearchOrFilter,
  formatPostgrestIlikePattern,
  sanitizeSearchQuery,
};

export const PRODUCT_LIST_SELECT = `
  id, name, name_ar, slug, short_description, short_description_ar,
  description, description_ar, price, compare_at_price, stock,
  warranty, warranty_ar, free_gift, free_gift_ar, badge_text, badge_text_ar,
  is_featured, is_best_deal, is_today_deal, is_best_seller, is_new_arrival,
  deal_ends_at, is_active, specifications, specifications_ar,
  is_arabic_reviewed, arabic_updated_at, translation_metadata,
  category_id, brand_id,
  category:categories (id, name, name_ar, slug),
  brand:brands (id, name, name_ar, slug),
  product_images (
    id, image_url, alt_text, alt_text_ar, is_primary, display_order
  )
`;

// Default settings if database table is not yet initialized
export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  store_name: "MOBILE DEALS",
  store_name_ar: "موبايل ديلز",
  whatsapp_number: "+97455000000",
  support_phone: "+97455000000",
  store_email: "support@mobiledeals.qa",
  currency: "QAR",
  shipping_charge: 0,
  free_delivery_threshold: 100,
  announcement_bar: {
    enabled: true,
    items: [
      "Cash on Delivery Available",
      "Order on WhatsApp",
      "100% Genuine Products",
    ],
    items_ar: [
      "الدفع عند الاستلام متاح",
      "الطلب عبر واتساب",
      "منتجات أصلية 100%",
    ],
  },
  trust_badges: {
    items: [
      { title: "Top Brands", title_ar: "أفضل العلامات التجارية", subtitle: "100% Authentic gear", subtitle_ar: "منتجات أصلية 100%", icon: "trophy" },
      { title: "Qatar Wide Delivery", title_ar: "توصيل شامل لكل قطر", subtitle: "Fast doorstep shipping", subtitle_ar: "شحن سريع حتى باب منزلك", icon: "truck" },
      { title: "Best Prices", title_ar: "أفضل الأسعار", subtitle: "Unbeatable Qatar deals", subtitle_ar: "عروض تنافسية حصرية", icon: "thumbs-up" },
      { title: "Dedicated Support", title_ar: "دعم مخصص", subtitle: "WhatsApp assistance", subtitle_ar: "مساعدة مباشرة عبر واتساب", icon: "headset" },
      { title: "Secure Ordering", title_ar: "طلب آمن ومضمون", subtitle: "Cash on Delivery verified", subtitle_ar: "دفع نقدي موثوق عند الاستلام", icon: "shield-check" },
    ],
  },
  homepage_spotlight: {
    enabled: true,
    show_new_badge: true,
    show_new_trending_col: true,
    show_hero_picks_col: true,
    show_in_focus_col: true,
  },
  loyalty_program: { ...DEFAULT_LOYALTY_SETTINGS },
};

/**
 * Fetch all active categories sorted by display_order.
 * Gracefully returns empty array if no categories or table does not exist.
 */
export async function getCategories(): Promise<Category[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("categories")
      .select(
        "id, name, name_ar, slug, description, description_ar, image_url, icon_name, display_order, is_active, is_arabic_reviewed, arabic_updated_at, translation_metadata"
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) {
      return [];
    }

    return (data as Category[]) || [];
  } catch (err) {
    console.warn("Could not fetch categories:", err);
    return [];
  }
}

/**
 * Fetch active hero/promotional banners.
 */
export async function getBanners(): Promise<Banner[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("banners")
      .select(
        "id, title, title_ar, highlighted_text, highlighted_text_ar, description, description_ar, primary_cta_text, primary_cta_text_ar, primary_cta_link, secondary_cta_text, secondary_cta_text_ar, secondary_cta_link, desktop_image_url, mobile_image_url, cloudinary_public_id, position, display_order, is_active, is_arabic_reviewed, arabic_updated_at, translation_metadata"
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) {
      return [];
    }

    return (data as Banner[]) || [];
  } catch (err) {
    console.warn("Could not fetch banners:", err);
    return [];
  }
}

/**
 * Fetch today's best deals products.
 * Relational join with product_images avoids N+1 queries.
 */
export async function getTodayDeals(): Promise<Product[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .eq("is_active", true)
      .or("is_today_deal.eq.true,is_best_deal.eq.true")
      .order("created_at", { ascending: false })
      .limit(12);

    if (error) {
      return [];
    }

    return (data as unknown as Product[]) || [];
  } catch (err) {
    console.warn("Could not fetch today deals:", err);
    return [];
  }
}

/**
 * Fetch featured products.
 */
export async function getFeaturedProducts(): Promise<Product[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .eq("is_active", true)
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(12);

    if (error) {
      return [];
    }

    return (data as unknown as Product[]) || [];
  } catch (err) {
    console.warn("Could not fetch featured products:", err);
    return [];
  }
}

/**
 * Fetch Best Deal products only (is_best_deal = true), max 10.
 */
export async function getBestDeals(): Promise<Product[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .eq("is_active", true)
      .eq("is_best_deal", true)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      return [];
    }

    return (data as unknown as Product[]) || [];
  } catch (err) {
    console.warn("Could not fetch best deals:", err);
    return [];
  }
}

/**
 * Fetch New Arrival products (is_new_arrival = true), max 8.
 */
export async function getNewArrivals(): Promise<Product[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .eq("is_active", true)
      .eq("is_new_arrival", true)
      .order("created_at", { ascending: false })
      .limit(8);

    if (error) {
      return [];
    }

    return (data as unknown as Product[]) || [];
  } catch (err) {
    console.warn("Could not fetch new arrivals:", err);
    return [];
  }
}

/**
 * Fetch Best Seller / Trending products (is_best_seller = true), max 8.
 */
export async function getBestSellers(): Promise<Product[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .eq("is_active", true)
      .eq("is_best_seller", true)
      .order("created_at", { ascending: false })
      .limit(8);

    if (error) {
      return [];
    }

    return (data as unknown as Product[]) || [];
  } catch (err) {
    console.warn("Could not fetch best sellers:", err);
    return [];
  }
}

/**
 * Fetch latest active products as a lightweight spotlight fallback, max 12.
 */
export async function getLatestProducts(limit = 12): Promise<Product[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      return [];
    }

    return (data as unknown as Product[]) || [];
  } catch (err) {
    console.warn("Could not fetch latest products:", err);
    return [];
  }
}

/**
 * Fetch all active brands sorted by CMS display_order then name.
 * Gracefully falls back if optional display_order/bg_color columns are not yet migrated.
 */
export async function getBrands(): Promise<Brand[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("brands")
      .select("id, name, name_ar, slug, logo_url, display_order, bg_color, is_active")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true });

    if (!error) {
      return (data as Brand[]) || [];
    }

    // Backwards-compatible fallback when SQL migration hasn't been applied yet
    const fallback = await supabase
      .from("brands")
      .select("id, name, name_ar, slug, logo_url, is_active")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (fallback.error) {
      return [];
    }

    return (fallback.data as Brand[]) || [];
  } catch (err) {
    console.warn("Could not fetch brands:", err);
    return [];
  }
}

/**
 * Fetch all active products for the all-products / shop listing page, max 200.
 */
export async function getAllProducts(): Promise<Product[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      return [];
    }

    return (data as unknown as Product[]) || [];
  } catch (err) {
    console.warn("Could not fetch all products:", err);
    return [];
  }
}

/**
 * Fetch related active products (same category first, then same brand or featured), excluding current product.
 */
export async function getRelatedProducts(
  productId: string,
  categoryId?: string | null,
  brandId?: string | null,
  limit = 5
): Promise<Product[]> {
  try {
    const supabase = createPublicClient();
    const collected: Product[] = [];
    const seen = new Set<string>([productId]);

    const pushUnique = (rows: Product[]) => {
      for (const row of rows) {
        if (collected.length >= limit) break;
        if (!row?.id || seen.has(row.id)) continue;
        seen.add(row.id);
        collected.push(row);
      }
    };

    if (categoryId) {
      const { data } = await supabase
        .from("products")
        .select(PRODUCT_LIST_SELECT)
        .eq("is_active", true)
        .eq("category_id", categoryId)
        .neq("id", productId)
        .order("created_at", { ascending: false })
        .limit(limit);
      pushUnique((data as unknown as Product[]) || []);
    }

    if (collected.length < limit && brandId) {
      const { data } = await supabase
        .from("products")
        .select(PRODUCT_LIST_SELECT)
        .eq("is_active", true)
        .eq("brand_id", brandId)
        .neq("id", productId)
        .order("created_at", { ascending: false })
        .limit(limit);
      pushUnique((data as unknown as Product[]) || []);
    }

    if (collected.length < limit) {
      const { data } = await supabase
        .from("products")
        .select(PRODUCT_LIST_SELECT)
        .eq("is_active", true)
        .neq("id", productId)
        .order("created_at", { ascending: false })
        .limit(limit + 2);
      pushUnique((data as unknown as Product[]) || []);
    }

    return collected.slice(0, limit);
  } catch (err) {
    console.warn("Could not fetch related products:", err);
    return [];
  }
}

/**
 * Fetch a single product by slug with all images, variants, and brand.
 */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(
        `
        *,
        brand:brands (*),
        category:categories (*),
        product_images (*),
        product_variants (*)
      `
      )
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data as unknown as Product;
  } catch (err) {
    console.warn("Could not fetch product by slug:", err);
    return null;
  }
}

/**
 * Fetch products in a specific category.
 */
export async function getProductsByCategory(categorySlug: string): Promise<{
  category: Category | null;
  products: Product[];
}> {
  try {
    const supabase = createPublicClient();
    // First get category
    const { data: category } = await supabase
      .from("categories")
      .select("*")
      .eq("slug", categorySlug)
      .eq("is_active", true)
      .maybeSingle();

    if (!category) {
      return { category: null, products: [] };
    }

    const { data: products } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .eq("category_id", category.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    return {
      category: category as Category,
      products: (products as unknown as Product[]) || [],
    };
  } catch (err) {
    console.warn("Could not fetch products by category:", err);
    return { category: null, products: [] };
  }
}

/**
 * Search products by query string across English & Arabic fields using safe PostgREST encoding.
 */
export async function searchProducts(query: string): Promise<Product[]> {
  const filterClause = buildProductSearchOrFilter(query);
  if (!filterClause) {
    return [];
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .eq("is_active", true)
      .or(filterClause)
      .limit(20);

    if (error) {
      console.error("searchProducts error:", error);
      return [];
    }

    return (data as unknown as Product[]) || [];
  } catch (err) {
    console.warn("Could not search products:", err);
    return [];
  }
}

/**
 * Fetch site settings from Supabase or fallback to defaults.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("key, value")
      .eq("is_public", true);

    if (error || !data || data.length === 0) {
      return DEFAULT_SITE_SETTINGS;
    }

    const merged: SiteSettings = { ...DEFAULT_SITE_SETTINGS };

    data.forEach((row) => {
      if (row.key === "general" && typeof row.value === "object") {
        Object.assign(merged, row.value);
      } else if (row.key === "announcement_bar" && typeof row.value === "object") {
        merged.announcement_bar = row.value as SiteSettings["announcement_bar"];
      } else if (row.key === "trust_badges" && typeof row.value === "object") {
        merged.trust_badges = row.value as SiteSettings["trust_badges"];
      } else if (row.key === "homepage_spotlight" && typeof row.value === "object") {
        merged.homepage_spotlight = {
          ...DEFAULT_SITE_SETTINGS.homepage_spotlight!,
          ...(row.value as SiteSettings["homepage_spotlight"]),
        };
      } else if (row.key === "loyalty_program" && typeof row.value === "object") {
        merged.loyalty_program = {
          ...DEFAULT_LOYALTY_SETTINGS,
          ...(row.value as SiteSettings["loyalty_program"]),
        };
      }
    });

    return merged;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

/**
 * Fetch active reward products for the DealPoints / Rewards storefront page.
 * Gracefully returns [] if the loyalty SQL migration has not been executed yet.
 */
export async function getRewardProducts(): Promise<RewardProduct[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("reward_products")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("points_cost", { ascending: true });

    if (error) {
      return [];
    }

    return (data as RewardProduct[]) || [];
  } catch {
    return [];
  }
}
