"use client";

import React from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Product, SiteSettings } from "@/types/database";
import { resolveProductContent } from "@/lib/i18n/content-resolver";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import { formatPrice } from "@/lib/formatters";
import { ArrowRight } from "lucide-react";

interface HomepageSpotlightProps {
  newArrivals: Product[];
  trendingProducts?: Product[];
  heroDeals: Product[];
  inFocus: Product[];
  fallbackProducts?: Product[];
  currency?: string;
  config?: SiteSettings["homepage_spotlight"];
}

/**
 * Picks up to `count` products from primary list, avoiding already-picked IDs when possible,
 * then gracefully backfills from `fallback` so every 2x2 spotlight card stays visually balanced.
 */
function pickSpotlightItems(
  primary: Product[],
  fallback: Product[],
  usedIds: Set<string>,
  count = 4
): Product[] {
  const picked: Product[] = [];

  const pushUnique = (list: Product[], allowUsed: boolean) => {
    for (const item of list) {
      if (picked.length >= count) break;
      if (picked.some((p) => p.id === item.id)) continue;
      if (!allowUsed && usedIds.has(item.id)) continue;
      picked.push(item);
      usedIds.add(item.id);
    }
  };

  pushUnique(primary, false);
  pushUnique(fallback, false);
  pushUnique(primary, true);
  pushUnique(fallback, true);

  return picked;
}

function SpotlightMiniCard({
  product,
  locale,
  isRtl,
  currency,
  ribbonLabel,
}: {
  product: Product;
  locale: string;
  isRtl: boolean;
  currency: string;
  ribbonLabel?: string | null;
}) {
  const resolved = resolveProductContent(product, locale);
  const primaryImgObj =
    resolved.product_images.find((img) => img.is_primary) ||
    resolved.product_images[0] ||
    null;
  const imgUrl = primaryImgObj?.image_url
    ? getOptimizedImageUrl(primaryImgObj.image_url, "card")
    : null;
  const imgAlt = primaryImgObj?.displayAltText || resolved.displayName;

  const hasDiscount =
    Boolean(product.compare_at_price) &&
    Number(product.compare_at_price) > Number(product.price);

  return (
    <Link
      href={`/products/${product.slug}`}
      prefetch={false}
      className="group flex flex-col bg-white rounded-xl border border-neutral-200/80 overflow-hidden hover:border-[#8A1538]/35 hover:shadow-[0_8px_20px_rgba(15,23,42,0.08)] transition-all duration-200 h-full"
    >
      {/* Clean Soft-Gray Product Stage with Optional Angled Yellow Top Ribbon */}
      <div className="relative w-full aspect-square bg-[#F2F3F5] overflow-hidden flex items-center justify-center">
        {imgUrl ? (
          <Image
            src={imgUrl}
            alt={imgAlt}
            fill
            sizes="(max-width: 640px) 44vw, (max-width: 1024px) 22vw, 185px"
            className="object-contain p-3 mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <span className="text-3xl">📱</span>
        )}

        {/* Top-End Angled Yellow Ribbon Badge ("New" / "Trending") */}
        {ribbonLabel && (
          <span
            className="absolute top-2 end-0 z-10 inline-flex items-center justify-center bg-[#FFE01B] text-neutral-950 text-[10px] sm:text-[11px] font-extrabold leading-none tracking-tight ps-4 pe-2.5 py-1.5 shadow-[0_2px_6px_rgba(0,0,0,0.08)]"
            style={{
              clipPath: isRtl
                ? "polygon(0 0, calc(100% - 9px) 0, 100% 100%, 0 100%)"
                : "polygon(9px 0, 100% 0, 100% 100%, 0 100%)",
            }}
          >
            {ribbonLabel}
          </span>
        )}
      </div>

      {/* Product Meta & Bold Price */}
      <div className="flex flex-col flex-1 p-2.5 sm:p-3 bg-white min-w-0">
        {resolved.displayBrandName ? (
          <>
            <span className="text-[11px] sm:text-xs font-bold text-neutral-900 line-clamp-1 leading-tight">
              {resolved.displayBrandName}
            </span>
            <h3
              className="text-[10.5px] sm:text-[11.5px] font-medium text-neutral-600 group-hover:text-[#8A1538] transition-colors line-clamp-1 leading-snug mt-0.5"
              title={resolved.displayName}
            >
              {resolved.displayName}
            </h3>
          </>
        ) : (
          <>
            <h3
              className="text-[11px] sm:text-xs font-bold text-neutral-900 group-hover:text-[#8A1538] transition-colors line-clamp-1 leading-tight"
              title={resolved.displayName}
            >
              {resolved.displayName}
            </h3>
            <p
              className="text-[10.5px] sm:text-[11px] text-neutral-500 line-clamp-1 mt-0.5"
              title={resolved.displayShortDescription || ""}
            >
              {resolved.displayShortDescription || "\u00A0"}
            </p>
          </>
        )}

        <div className="mt-auto pt-2 flex items-baseline gap-1.5 flex-wrap">
          <span className="text-sm sm:text-[15px] font-black text-neutral-950 tracking-tight">
            {formatPrice(product.price, locale, currency)}
          </span>
          {hasDiscount && (
            <span className="text-[10px] text-neutral-400 line-through">
              {formatPrice(Number(product.compare_at_price), locale, currency)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function HomepageSpotlight({
  newArrivals = [],
  trendingProducts = [],
  heroDeals = [],
  inFocus = [],
  fallbackProducts = [],
  currency = "QAR",
  config,
}: HomepageSpotlightProps) {
  const locale = useLocale();
  const isRtl = locale === "ar";
  const tHome = useTranslations("home");
  const tCommon = useTranslations("common");

  // CMS Master Toggle: Allow Admin to switch the entire section OFF
  const isSectionEnabled = config?.enabled ?? true;
  if (!isSectionEnabled) return null;

  const showNewBadge = config?.show_new_badge ?? true;
  const showNewTrendingCol = config?.show_new_trending_col ?? true;
  const showHeroPicksCol = config?.show_hero_picks_col ?? true;
  const showInFocusCol = config?.show_in_focus_col ?? true;

  const enabledColumnsCount =
    Number(showNewTrendingCol) + Number(showHeroPicksCol) + Number(showInFocusCol);
  if (enabledColumnsCount === 0) return null;

  const allPool = [
    ...newArrivals,
    ...trendingProducts,
    ...heroDeals,
    ...inFocus,
    ...fallbackProducts,
  ];
  if (allPool.length === 0) return null;

  const usedIds = new Set<string>();

  // Column 1: Top 2 "New" + Bottom 2 "Trending"
  const newRowItems = showNewTrendingCol
    ? pickSpotlightItems(newArrivals, allPool, usedIds, 2)
    : [];
  const trendingRowItems = showNewTrendingCol
    ? pickSpotlightItems(
        trendingProducts.length > 0 ? trendingProducts : newArrivals,
        allPool,
        usedIds,
        2
      )
    : [];

  // Column 2: 4 Hero Picks
  const heroItems = showHeroPicksCol
    ? pickSpotlightItems(heroDeals, allPool, usedIds, 4)
    : [];

  // Column 3: 4 In Focus
  const focusItems = showInFocusCol
    ? pickSpotlightItems(inFocus, allPool, usedIds, 4)
    : [];

  const gridColsClass =
    enabledColumnsCount === 3
      ? "lg:grid-cols-3"
      : enabledColumnsCount === 2
      ? "lg:grid-cols-2"
      : "lg:grid-cols-1 max-w-xl mx-auto";

  return (
    <section className="py-3 sm:py-5 bg-white">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        {/* Soft Warm-Cream Retail Showcase Frame with Subtle Top Accent */}
        <div className="rounded-2xl bg-[#F7F9E8] border border-[#E9ECD4] border-t-4 border-t-[#8A1538] p-3 sm:p-4 shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          <div className={`grid grid-cols-1 ${gridColsClass} gap-3.5 sm:gap-4 items-stretch`}>
            {/* Column 1: New & Trending (2x2 with Top Yellow "New" & "Trending" Ribbons) */}
            {showNewTrendingCol && (
              <div className="flex flex-col rounded-2xl bg-white p-3.5 sm:p-4 border border-neutral-200/60 shadow-[0_1px_6px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
                  <h2 className="text-base sm:text-[17px] font-extrabold text-neutral-900 tracking-tight">
                    {tHome("newAndTrending")}
                  </h2>
                  <Link
                    href="/shop?deal=new_arrival"
                    prefetch={false}
                    className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#8A1538] hover:text-[#6e102c] transition-colors group"
                  >
                    <span>{tCommon("viewAll")}</span>
                    <ArrowRight className="w-3 h-3 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 flex-1">
                  {newRowItems.map((prod) => (
                    <SpotlightMiniCard
                      key={`new-${prod.id}`}
                      product={prod}
                      locale={locale}
                      isRtl={isRtl}
                      currency={currency}
                      ribbonLabel={showNewBadge ? tHome("newBadge") : null}
                    />
                  ))}
                  {trendingRowItems.map((prod) => (
                    <SpotlightMiniCard
                      key={`trending-${prod.id}`}
                      product={prod}
                      locale={locale}
                      isRtl={isRtl}
                      currency={currency}
                      ribbonLabel={showNewBadge ? tHome("trendingBadge") : null}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Column 2: Hero Picks (2x2) */}
            {showHeroPicksCol && (
              <div className="flex flex-col rounded-2xl bg-white p-3.5 sm:p-4 border border-neutral-200/60 shadow-[0_1px_6px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
                  <h2 className="text-base sm:text-[17px] font-extrabold text-neutral-900 tracking-tight">
                    {tHome("heroPicks")}
                  </h2>
                  <Link
                    href="/shop?deal=best_deal"
                    prefetch={false}
                    className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#8A1538] hover:text-[#6e102c] transition-colors group"
                  >
                    <span>{tCommon("viewAll")}</span>
                    <ArrowRight className="w-3 h-3 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 flex-1">
                  {heroItems.map((prod) => (
                    <SpotlightMiniCard
                      key={`hero-${prod.id}`}
                      product={prod}
                      locale={locale}
                      isRtl={isRtl}
                      currency={currency}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Column 3: In Focus (2x2) */}
            {showInFocusCol && (
              <div className="flex flex-col rounded-2xl bg-white p-3.5 sm:p-4 border border-neutral-200/60 shadow-[0_1px_6px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
                  <h2 className="text-base sm:text-[17px] font-extrabold text-neutral-900 tracking-tight">
                    {tHome("inFocus")}
                  </h2>
                  <Link
                    href="/shop?deal=featured"
                    prefetch={false}
                    className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#8A1538] hover:text-[#6e102c] transition-colors group"
                  >
                    <span>{tCommon("viewAll")}</span>
                    <ArrowRight className="w-3 h-3 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 flex-1">
                  {focusItems.map((prod) => (
                    <SpotlightMiniCard
                      key={`focus-${prod.id}`}
                      product={prod}
                      locale={locale}
                      isRtl={isRtl}
                      currency={currency}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
