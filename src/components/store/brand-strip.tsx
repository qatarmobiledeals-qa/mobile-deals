"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Brand } from "@/types/database";
import { resolveBrandContent } from "@/lib/i18n/content-resolver";
import { normalizeHexColor, resolveBrandCircleStyle } from "@/lib/brand-style";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import { ChevronLeft, ChevronRight, Check, LayoutGrid, ArrowRight } from "lucide-react";

interface BrandStripProps {
  brands: Brand[];
  /**
   * "link" navigates to /shop?brand=<slug> (used on Homepage).
   * "filter" toggles active brand filters live (used on /shop & /categories/[slug]).
   */
  mode?: "link" | "filter";
  selectedBrands?: string[];
  onToggleBrand?: (slugOrId: string) => void;
  onClearBrands?: () => void;
}

/**
 * When Admin sets an explicit custom bg_color (e.g. for a transparent white PNG),
 * preserve transparency via `thumb` and pad inside the chosen circle color.
 * Otherwise, use Cloudinary `circle` (`b_auto:border`) so any rectangular or
 * colored brand tile fills 100% of the circle seamlessly with zero square box seams.
 */
function getBrandImagePresentation(brand: Brand): {
  src: string | null;
  isFullBleed: boolean;
} {
  if (!brand.logo_url) return { src: null, isFullBleed: false };
  const isSvg = brand.logo_url.toLowerCase().endsWith(".svg");
  const hasExplicitBg = Boolean(normalizeHexColor(brand.bg_color));

  if (isSvg || hasExplicitBg) {
    return {
      src: isSvg ? brand.logo_url : getOptimizedImageUrl(brand.logo_url, "thumb"),
      isFullBleed: false,
    };
  }

  return {
    src: getOptimizedImageUrl(brand.logo_url, "circle"),
    isFullBleed: true,
  };
}

export function BrandStrip({
  brands = [],
  mode = "link",
  selectedBrands = [],
  onToggleBrand,
  onClearBrands,
}: BrandStripProps) {
  const locale = useLocale();
  const isRtl = locale === "ar";
  const tHome = useTranslations("home");
  const tShop = useTranslations("shop");
  const tCommon = useTranslations("common");

  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const maxScroll = Math.max(0, scrollWidth - clientWidth);
    if (maxScroll <= 8) {
      setCanScrollPrev(false);
      setCanScrollNext(false);
      return;
    }
    if (isRtl) {
      const absLeft = Math.abs(scrollLeft);
      setCanScrollPrev(absLeft > 8);
      setCanScrollNext(absLeft < maxScroll - 8);
    } else {
      setCanScrollPrev(scrollLeft > 8);
      setCanScrollNext(scrollLeft < maxScroll - 8);
    }
  }, [isRtl]);

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [brands, checkScroll]);

  if (!brands || brands.length === 0) return null;

  const handleScroll = (direction: "prev" | "next") => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(280, el.clientWidth * 0.78);
    const multiplier = isRtl
      ? direction === "prev"
        ? 1
        : -1
      : direction === "prev"
      ? -1
      : 1;
    el.scrollBy({ left: distance * multiplier, behavior: "smooth" });
    setTimeout(checkScroll, 320);
  };

  // Interactive circular brand filter bar for /shop and /categories/[slug]
  if (mode === "filter") {
    const hasSelectedBrand = selectedBrands.length > 0;
    return (
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-2xs px-3.5 sm:px-5 py-3.5 sm:py-4 mb-5 relative">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-1 h-4 bg-[#8A1538] rounded-full inline-block" />
            <span className="text-xs sm:text-sm font-extrabold text-neutral-900 tracking-tight">
              {tShop("shopByBrand")}
            </span>
          </div>

          {(canScrollPrev || canScrollNext) && (
            <div className="hidden md:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleScroll("prev")}
                disabled={!canScrollPrev}
                aria-label={tHome("prevBrands")}
                className="p-1.5 rounded-full border border-neutral-200 bg-white text-neutral-600 hover:bg-[#8A1538] hover:text-white hover:border-[#8A1538] transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => handleScroll("next")}
                disabled={!canScrollNext}
                aria-label={tHome("nextBrands")}
                className="p-1.5 rounded-full border border-neutral-200 bg-white text-neutral-600 hover:bg-[#8A1538] hover:text-white hover:border-[#8A1538] transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>

        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex items-start gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-1 pt-1 scroll-smooth"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {/* "All Brands" reset circle */}
          {onClearBrands && (
            <button
              type="button"
              onClick={onClearBrands}
              className="group shrink-0 flex flex-col items-center w-[66px] sm:w-[76px] text-center cursor-pointer"
            >
              <div
                className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center transition-all duration-200 ${
                  !hasSelectedBrand
                    ? "bg-[#8A1538] text-white ring-2 ring-[#8A1538] ring-offset-2 shadow-md"
                    : "bg-neutral-100 text-neutral-600 ring-1 ring-neutral-200 group-hover:bg-neutral-200/80"
                }`}
              >
                <LayoutGrid className="w-5 h-5" />
              </div>
              <span
                className={`mt-1.5 text-[10.5px] sm:text-[11px] leading-tight line-clamp-1 ${
                  !hasSelectedBrand
                    ? "font-extrabold text-[#8A1538]"
                    : "font-semibold text-neutral-700 group-hover:text-neutral-950"
                }`}
              >
                {tShop("allBrandsChip")}
              </span>
            </button>
          )}

          {brands.map((brand) => {
            const resolved = resolveBrandContent(brand, locale);
            const circleStyle = resolveBrandCircleStyle(brand);
            const { src: logoSrc, isFullBleed } = getBrandImagePresentation(brand);
            const isSelected =
              selectedBrands.includes(brand.slug) || selectedBrands.includes(brand.id);

            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => onToggleBrand?.(brand.slug || brand.id)}
                aria-pressed={isSelected}
                className="group shrink-0 flex flex-col items-center w-[66px] sm:w-[76px] text-center cursor-pointer"
              >
                <div className="relative">
                  <div
                    className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden flex items-center justify-center transition-all duration-200 group-hover:-translate-y-0.5 ${
                      isSelected
                        ? "ring-2 ring-[#8A1538] ring-offset-2 shadow-md scale-[1.03]"
                        : "ring-1 ring-black/10 shadow-[0_2px_10px_rgba(15,23,42,0.07)] group-hover:ring-[#8A1538]/45 group-hover:shadow-md"
                    }`}
                    style={{ backgroundColor: circleStyle.bgColor }}
                  >
                    {logoSrc ? (
                      <Image
                        src={logoSrc}
                        alt={resolved.displayName}
                        fill
                        sizes="64px"
                        className={
                          isFullBleed
                            ? "object-cover transition-transform duration-300 group-hover:scale-106"
                            : "object-contain p-2.5 transition-transform duration-300 group-hover:scale-108"
                        }
                        loading="lazy"
                      />
                    ) : (
                      <span
                        className={`px-1.5 text-center text-[10px] font-black tracking-tight uppercase leading-tight line-clamp-2 ${
                          circleStyle.isDark ? "text-white" : "text-neutral-900"
                        }`}
                      >
                        {resolved.displayName}
                      </span>
                    )}
                  </div>

                  {isSelected && (
                    <span className="absolute -top-0.5 -end-0.5 w-4.5 h-4.5 rounded-full bg-[#8A1538] text-white flex items-center justify-center shadow-sm ring-2 ring-white">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>

                <span
                  className={`mt-1.5 text-[10.5px] sm:text-[11px] leading-tight line-clamp-1 max-w-full transition-colors ${
                    isSelected
                      ? "font-extrabold text-[#8A1538]"
                      : "font-semibold text-neutral-700 group-hover:text-[#8A1538]"
                  }`}
                >
                  {resolved.displayName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Homepage Circular Brand Logos Row — seamless full-bleed round medallions, 10-column desktop alignment
  const shouldCenterDesktop = brands.length <= 10;

  return (
    <section
      id="brands"
      aria-label={tHome("shopByBrand")}
      className="pt-3 pb-2 sm:pt-5 sm:pb-3 bg-white relative"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 relative">
        {/* Compact Mobile Section Header for clear visual hierarchy */}
        <div className="flex lg:hidden items-center justify-between mb-2 px-0.5">
          <div className="flex items-center gap-1.5">
            <span className="w-1 h-4 bg-[#8A1538] rounded-full inline-block" />
            <h2 className="text-xs sm:text-sm font-black text-neutral-900 tracking-tight">
              {tHome("shopByBrand")}
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#8A1538]"
          >
            <span>{tCommon("viewAll")}</span>
            <ArrowRight className="w-3 h-3 rtl:rotate-180" />
          </Link>
        </div>

        {/* Soft edge fade masks on desktop when scrollable so overflowing circles never look harshly sliced */}
        {canScrollPrev && (
          <div className="hidden lg:block pointer-events-none absolute start-6 top-0 bottom-0 w-12 bg-gradient-to-r rtl:bg-gradient-to-l from-white via-white/75 to-transparent z-10" />
        )}
        {canScrollNext && (
          <div className="hidden lg:block pointer-events-none absolute end-6 top-0 bottom-0 w-12 bg-gradient-to-l rtl:bg-gradient-to-r from-white via-white/75 to-transparent z-10" />
        )}

        {/* Crisp Desktop Scroll Arrows */}
        {canScrollPrev && (
          <button
            type="button"
            onClick={() => handleScroll("prev")}
            aria-label={tHome("prevBrands")}
            className="hidden lg:flex items-center justify-center absolute start-2 top-[44px] z-20 w-8 h-8 rounded-full bg-white border border-neutral-200/90 text-neutral-700 hover:bg-[#8A1538] hover:text-white hover:border-[#8A1538] shadow-md transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
          </button>
        )}

        {canScrollNext && (
          <button
            type="button"
            onClick={() => handleScroll("next")}
            aria-label={tHome("nextBrands")}
            className="hidden lg:flex items-center justify-center absolute end-2 top-[44px] z-20 w-8 h-8 rounded-full bg-white border border-neutral-200/90 text-neutral-700 hover:bg-[#8A1538] hover:text-white hover:border-[#8A1538] shadow-md transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        )}

        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className={`flex items-start gap-2.5 sm:gap-4 lg:gap-[18px] overflow-x-auto no-scrollbar py-1 px-0.5 scroll-smooth snap-x ${
            shouldCenterDesktop ? "lg:justify-center" : ""
          }`}
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {brands.map((brand) => {
            const resolved = resolveBrandContent(brand, locale);
            const circleStyle = resolveBrandCircleStyle(brand);
            const { src: logoSrc, isFullBleed } = getBrandImagePresentation(brand);

            return (
              <Link
                key={brand.id}
                href={`/shop?brand=${encodeURIComponent(brand.slug)}`}
                prefetch={false}
                className="group shrink-0 snap-start flex flex-col items-center text-center w-[62px] sm:w-[78px] lg:w-[106px] focus:outline-none"
              >
                {/* Compact Mobile Circle -> Full Desktop Medallion */}
                <div
                  className="relative w-[54px] h-[54px] sm:w-[68px] sm:h-[68px] lg:w-[84px] lg:h-[84px] rounded-full overflow-hidden flex items-center justify-center ring-1 ring-black/10 shadow-[0_3px_10px_rgba(15,23,42,0.07)] group-hover:-translate-y-1 group-hover:ring-2 group-hover:ring-[#8A1538]/45 group-hover:shadow-[0_10px_24px_rgba(138,21,56,0.15)] group-active:scale-95 transition-all duration-300"
                  style={{ backgroundColor: circleStyle.bgColor }}
                >
                  {logoSrc ? (
                    <Image
                      src={logoSrc}
                      alt={resolved.displayName}
                      fill
                      sizes="(max-width: 640px) 54px, (max-width: 1024px) 68px, 84px"
                      className={
                        isFullBleed
                          ? "object-cover transition-transform duration-300 group-hover:scale-106"
                          : "object-contain p-3 transition-transform duration-300 group-hover:scale-108"
                      }
                      loading="lazy"
                    />
                  ) : (
                    <span
                      className={`px-2 text-center text-[10px] sm:text-xs font-black tracking-tight uppercase leading-tight line-clamp-2 ${
                        circleStyle.isDark ? "text-white" : "text-neutral-900"
                      }`}
                    >
                      {resolved.displayName}
                    </span>
                  )}
                </div>

                <span className="mt-1.5 sm:mt-2 text-[10.5px] sm:text-xs font-semibold text-neutral-800 group-hover:text-[#8A1538] transition-colors line-clamp-1 max-w-full">
                  {resolved.displayName}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
