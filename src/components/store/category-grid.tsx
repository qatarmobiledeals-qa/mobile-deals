"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Category } from "@/types/database";
import { resolveCategoryContent } from "@/lib/i18n/content-resolver";
import {
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  LayoutGrid,
  ArrowRight,
} from "lucide-react";
import { getOptimizedImageUrl } from "@/lib/cloudinary";

interface CategoryGridProps {
  categories: Category[];
}

export function CategoryGrid({ categories = [] }: CategoryGridProps) {
  const locale = useLocale();
  const isRtl = locale === "ar";
  const tHome = useTranslations("home");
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
  }, [categories, checkScroll]);

  const handleScroll = (direction: "prev" | "next") => {
    const el = scrollRef.current;
    if (!el) return;
    const magnitude = Math.max(280, el.clientWidth * 0.78);
    const multiplier = isRtl
      ? direction === "prev"
        ? 1
        : -1
      : direction === "prev"
      ? -1
      : 1;
    el.scrollBy({ left: magnitude * multiplier, behavior: "smooth" });
    setTimeout(checkScroll, 320);
  };

  // Compact 8-item mobile grid (7 categories + View More)
  const mobileCategories = categories.slice(0, 7);
  const shouldCenterDesktop = categories.length + 1 <= 10;

  return (
    <section
      id="categories"
      aria-label={tHome("shopByCategory")}
      className="pt-2 pb-5 sm:pt-3 sm:pb-6 bg-white relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 relative z-10">
        {categories.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-3xl bg-neutral-50 border border-neutral-200/80 shadow-xs">
            <PackageOpen className="w-10 h-10 mx-auto text-neutral-400 mb-2.5" />
            <h3 className="text-base font-bold text-neutral-800">{tHome("noCategoriesFound")}</h3>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-sm mx-auto mt-1 mb-4">
              {tHome("noCategoriesDesc")}
            </p>
            <Link
              href="/#deals"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8A1538] text-white text-xs font-bold rounded-xl shadow-md hover:bg-[#6e102c] transition-all"
            >
              <span>{tHome("exploreDeals")}</span>
            </Link>
          </div>
        ) : (
          <>
            {/* 1. Mobile Modern App-Style Rounded-Square Category Tiles (Breaks up circular monotony!) */}
            <div className="lg:hidden">
              <div className="flex items-center justify-between mb-2.5 px-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-1 h-4 bg-[#8A1538] rounded-full inline-block" />
                  <h2 className="text-xs sm:text-sm font-black text-neutral-900 tracking-tight">
                    {tHome("shopByCategory")}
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

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 sm:gap-3">
                {mobileCategories.map((cat) => {
                  const resolvedCat = resolveCategoryContent(cat, locale);
                  const displayImg = getOptimizedImageUrl(cat.image_url, "tile");
                  return (
                    <Link
                      key={cat.id}
                      href={`/categories/${cat.slug}`}
                      prefetch={false}
                      className="group flex flex-col items-center text-center p-1.5 rounded-2xl bg-[#F7F8FA] border border-neutral-200/75 hover:border-[#8A1538]/35 active:scale-95 transition-all"
                    >
                      <div className="relative w-full aspect-square mb-1.5 rounded-xl bg-white overflow-hidden ring-1 ring-black/5 flex items-center justify-center shadow-2xs">
                        {cat.image_url ? (
                          <Image
                            src={displayImg}
                            alt={resolvedCat.displayName}
                            fill
                            sizes="(max-width: 640px) 22vw, 18vw"
                            className="object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <span className="text-xl">📦</span>
                        )}
                      </div>
                      <span className="text-[10px] sm:text-xs font-bold text-neutral-800 group-hover:text-[#8A1538] line-clamp-2 leading-tight px-0.5 pb-0.5 transition-colors">
                        {resolvedCat.displayName}
                      </span>
                    </Link>
                  );
                })}

                {/* "View More" Rounded-Square Tile */}
                <Link
                  href="/shop"
                  className="group flex flex-col items-center text-center p-1.5 rounded-2xl bg-[#8A1538]/[0.05] border border-[#8A1538]/20 hover:bg-[#8A1538]/10 active:scale-95 transition-all"
                >
                  <div className="relative w-full aspect-square mb-1.5 rounded-xl bg-white flex items-center justify-center text-[#8A1538] ring-1 ring-[#8A1538]/15 shadow-2xs">
                    <LayoutGrid className="w-6 h-6 stroke-[2]" />
                  </div>
                  <span className="text-[10px] sm:text-xs font-bold text-[#8A1538] leading-tight pb-0.5">
                    {tHome("viewMore")}
                  </span>
                </Link>
              </div>
            </div>

            {/* 2. Desktop Single-Row Circular Category Medallions (Aligned 10-column rhythm with Brands) */}
            <div className="hidden lg:block relative">
              {/* Soft edge fade masks when scrollable */}
              {canScrollPrev && (
                <div className="pointer-events-none absolute start-0 top-0 bottom-0 w-12 bg-gradient-to-r rtl:bg-gradient-to-l from-white via-white/75 to-transparent z-10" />
              )}
              {canScrollNext && (
                <div className="pointer-events-none absolute end-0 top-0 bottom-0 w-12 bg-gradient-to-l rtl:bg-gradient-to-r from-white via-white/75 to-transparent z-10" />
              )}

              {canScrollPrev && (
                <button
                  type="button"
                  onClick={() => handleScroll("prev")}
                  aria-label={tHome("prevCategories")}
                  className="flex items-center justify-center absolute -start-4 top-[44px] z-20 w-8 h-8 rounded-full bg-white border border-neutral-200/90 text-neutral-700 hover:bg-[#8A1538] hover:text-white hover:border-[#8A1538] shadow-md transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                </button>
              )}

              {canScrollNext && (
                <button
                  type="button"
                  onClick={() => handleScroll("next")}
                  aria-label={tHome("nextCategories")}
                  className="flex items-center justify-center absolute -end-4 top-[44px] z-20 w-8 h-8 rounded-full bg-white border border-neutral-200/90 text-neutral-700 hover:bg-[#8A1538] hover:text-white hover:border-[#8A1538] shadow-md transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              )}

              <div
                ref={scrollRef}
                onScroll={checkScroll}
                className={`flex items-start gap-[18px] overflow-x-auto no-scrollbar py-1.5 px-1 scroll-smooth snap-x ${
                  shouldCenterDesktop ? "justify-center" : ""
                }`}
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {categories.map((cat) => {
                  const resolvedCat = resolveCategoryContent(cat, locale);
                  const displayImg = getOptimizedImageUrl(cat.image_url, "circle");
                  return (
                    <Link
                      key={cat.id}
                      href={`/categories/${cat.slug}`}
                      prefetch={false}
                      className="group shrink-0 snap-start flex flex-col items-center text-center w-[106px]"
                    >
                      {/* Seamless Full-Bleed Circular Category Medallion inside Soft Outer Halo Ring */}
                      <div className="p-[3px] mb-2 rounded-full bg-gradient-to-b from-[#DCE8F8] to-[#ECF3FC] shadow-[0_4px_14px_rgba(15,23,42,0.06)] group-hover:-translate-y-1 group-hover:from-[#8A1538]/45 group-hover:to-[#8A1538]/20 group-hover:shadow-[0_10px_24px_rgba(138,21,56,0.14)] transition-all duration-300">
                        <div className="relative w-[78px] h-[78px] rounded-full bg-white overflow-hidden flex items-center justify-center ring-1 ring-black/5">
                          {cat.image_url ? (
                            <Image
                              src={displayImg}
                              alt={resolvedCat.displayName}
                              fill
                              sizes="78px"
                              className="object-cover group-hover:scale-106 transition-transform duration-300"
                              loading="lazy"
                            />
                          ) : (
                            <span className="text-2xl">📦</span>
                          )}
                        </div>
                      </div>

                      <h3 className="text-xs font-semibold text-neutral-800 line-clamp-2 leading-snug group-hover:text-[#8A1538] transition-colors">
                        {resolvedCat.displayName}
                      </h3>
                    </Link>
                  );
                })}

                {/* "View More" Circular Medallion at End */}
                <Link
                  href="/shop"
                  className="group shrink-0 snap-start flex flex-col items-center text-center w-[106px]"
                >
                  <div className="p-[3px] mb-2 rounded-full bg-gradient-to-b from-[#DCE8F8] to-[#ECF3FC] shadow-[0_4px_14px_rgba(15,23,42,0.06)] group-hover:-translate-y-1 group-hover:from-[#8A1538]/45 group-hover:to-[#8A1538]/20 group-hover:shadow-[0_10px_24px_rgba(138,21,56,0.14)] transition-all duration-300">
                    <div className="relative w-[78px] h-[78px] rounded-full bg-gradient-to-b from-[#F2F7FE] to-[#E4EFFB] flex items-center justify-center text-[#5B87B8] group-hover:from-[#8A1538]/10 group-hover:to-[#8A1538]/15 group-hover:text-[#8A1538] transition-all duration-300">
                      <LayoutGrid className="w-7 h-7 stroke-[2] group-hover:scale-108 transition-transform duration-300" />
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-neutral-800 group-hover:text-[#8A1538] leading-snug transition-colors">
                    {tHome("viewMore")}
                  </span>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
