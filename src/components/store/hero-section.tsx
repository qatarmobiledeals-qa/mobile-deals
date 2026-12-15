"use client";

import React, { useState, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Banner } from "@/types/database";
import { HeroBannerItem } from "./hero-banner-item";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface HeroSectionProps {
  banners?: Banner[];
  whatsappNumber?: string;
}

/**
 * Pure RTL-aware carousel slide track CSS transform helper.
 * Under dir="rtl", slides flow right-to-left, requiring positive translateX offsets.
 */
export function getHeroTrackTransform(currentIdx: number, locale: string): string {
  const isRtl = locale === "ar";
  const offset = isRtl ? currentIdx * 100 : -(currentIdx * 100);
  return `translateX(${offset}%)`;
}

export function HeroSection({
  banners = [],
  whatsappNumber = "+97455000000",
}: HeroSectionProps) {
  const locale = useLocale();
  const t = useTranslations("home");
  const isRtl = locale === "ar";

  // Fallback banners if database has no active banners yet
  const defaultBanners: Banner[] = [
    {
      id: "default-banner-1",
      title: t("defaultBanner1Title"),
      highlighted_text: t("defaultBanner1Tag"),
      description: t("defaultBanner1Desc"),
      primary_cta_text: t("shopDeals"),
      primary_cta_link: "/#deals",
      secondary_cta_text: t("orderOnWhatsApp"),
      secondary_cta_link: null,
      desktop_image_url:
        "https://images.unsplash.com/photo-1616469829941-c7200edec809?w=1400&auto=format&fit=crop&q=80",
      mobile_image_url: null,
      cloudinary_public_id: null,
      position: "hero",
      display_order: 1,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "default-banner-2",
      title: t("defaultBanner2Title"),
      highlighted_text: t("defaultBanner2Tag"),
      description: t("defaultBanner2Desc"),
      primary_cta_text: t("exploreDeals"),
      primary_cta_link: "/#deals",
      secondary_cta_text: t("orderOnWhatsApp"),
      secondary_cta_link: null,
      desktop_image_url:
        "https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=1400&auto=format&fit=crop&q=80",
      mobile_image_url: null,
      cloudinary_public_id: null,
      position: "hero",
      display_order: 2,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];

  // Active banners list
  const activeBanners =
    banners.length > 0
      ? banners.length === 1
        ? [banners[0], banners[0]]
        : banners
      : defaultBanners;

  const count = activeBanners.length;

  // Cloned array for seamless unidirectional infinite loop: [last, ...activeBanners, first]
  const slides = [activeBanners[count - 1], ...activeBanners, activeBanners[0]];

  // Index 1 corresponds to the first real banner
  const [currentIdx, setCurrentIdx] = useState(1);
  const [withTransition, setWithTransition] = useState(true);

  // Unconditional auto-slide timer: ALWAYS slides forward every 5 seconds under any condition (never paused by mouse)
  useEffect(() => {
    const timer = setInterval(() => {
      setWithTransition(true);
      setCurrentIdx((prev) => prev + 1);
    }, 5000);

    return () => clearInterval(timer);
  }, [count]);

  // Seamless jump on transition end
  const handleTransitionEnd = () => {
    if (currentIdx >= count + 1) {
      // Reached cloned first slide -> instantly jump to real first slide (index 1)
      setWithTransition(false);
      setCurrentIdx(1);
    } else if (currentIdx <= 0) {
      // Reached cloned last slide -> instantly jump to real last slide (index count)
      setWithTransition(false);
      setCurrentIdx(count);
    }
  };

  // Re-enable transition on next frame after seamless instant jump
  useEffect(() => {
    if (!withTransition) {
      const frame = requestAnimationFrame(() => {
        setWithTransition(true);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [withTransition]);

  const handlePrev = () => {
    setWithTransition(true);
    setCurrentIdx((prev) => prev - 1);
  };

  const handleNext = () => {
    setWithTransition(true);
    setCurrentIdx((prev) => prev + 1);
  };

  // Touch swipe handling for mobile
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (touchStartX === null || touchEndX === null) return;
    const distance = touchStartX - touchEndX;
    if (distance > 45) {
      if (isRtl) handlePrev();
      else handleNext();
    } else if (distance < -45) {
      if (isRtl) handleNext();
      else handlePrev();
    }
    setTouchStartX(null);
    setTouchEndX(null);
  };

  // Calculate real active dot index (0-based)
  const activeDotIndex = (currentIdx - 1 + count) % count;

  return (
    <section className="relative overflow-hidden bg-white pt-2.5 sm:pt-4 pb-1 sm:pb-2">
      {/* 1. Framed Hero Carousel (Clean Al Anees–style retail framing on desktop & mobile) */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative w-full overflow-hidden rounded-2xl bg-neutral-950 group select-none shadow-sm border border-neutral-200/60"
        >
          {/* Unidirectional Infinite Sliding Track */}
          <div
            onTransitionEnd={handleTransitionEnd}
            className={`flex w-full ${
              withTransition ? "transition-transform duration-700 ease-in-out" : ""
            }`}
            style={{ transform: getHeroTrackTransform(currentIdx, locale) }}
          >
            {slides.map((banner, idx) => (
              <div key={`${banner.id || "b"}-${idx}`} className="w-full shrink-0">
                <HeroBannerItem
                  banner={banner}
                  whatsappNumber={whatsappNumber}
                  priority={idx === 1}
                />
              </div>
            ))}
          </div>

          {/* Carousel Arrows (Desktop) */}
          {count > 1 && (
            <>
              <button
                onClick={handlePrev}
                aria-label={t("previousBanner")}
                className="hidden sm:flex absolute start-3 sm:start-5 top-1/2 -translate-y-1/2 z-30 p-2.5 sm:p-3 rounded-full bg-neutral-950/70 hover:bg-neutral-950 text-white border border-white/20 transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-2xl active:scale-90"
              >
                <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
              </button>

              <button
                onClick={handleNext}
                aria-label={t("nextBanner")}
                className="hidden sm:flex absolute end-3 sm:end-5 top-1/2 -translate-y-1/2 z-30 p-2.5 sm:p-3 rounded-full bg-neutral-950/70 hover:bg-neutral-950 text-white border border-white/20 transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-2xl active:scale-90"
              >
                <ChevronRight className="w-5 h-5 rtl:rotate-180" />
              </button>

              {/* Indicator Dots: inline-end-aligned on mobile to not obstruct bottom-start buttons, centered on desktop */}
              <div className="absolute bottom-3 sm:bottom-4 end-3 sm:end-auto sm:left-1/2 sm:-translate-x-1/2 z-30 flex items-center gap-1.5 sm:gap-2 bg-neutral-950/70 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full border border-white/15">
                {activeBanners.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setWithTransition(true);
                      setCurrentIdx(idx + 1);
                    }}
                    aria-label={t("goToSlide", { index: idx + 1 })}
                    className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      activeDotIndex === idx
                        ? "w-5 sm:w-7 bg-[#ff4b77] sm:bg-white shadow-lg"
                        : "w-1.5 sm:w-2 bg-white/40 hover:bg-white/70"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
