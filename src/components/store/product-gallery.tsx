"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ProductImage } from "@/types/database";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import { resolveProductImages } from "@/lib/i18n/content-resolver";
import { ChevronLeft, ChevronRight, ZoomIn, X } from "lucide-react";

interface ProductGalleryProps {
  images?: ProductImage[];
  productName: string;
}

export function ProductGallery({ images = [], productName }: ProductGalleryProps) {
  const locale = useLocale();
  const isRtl = locale === "ar";
  const t = useTranslations("product");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);

  const resolvedImages = resolveProductImages(images, locale, productName);
  const total = resolvedImages.length;
  const safeIdx = total > 0 ? Math.min(selectedIdx, total - 1) : 0;
  const currentImg = resolvedImages[safeIdx] || null;
  const activeImage = currentImg?.image_url || null;

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setSelectedIdx((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setSelectedIdx((prev) => (prev + 1) % total);
  }, [total]);

  // Keyboard support inside fullscreen lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      } else if (e.key === "ArrowLeft") {
        if (isRtl) goNext();
        else goPrev();
      } else if (e.key === "ArrowRight") {
        if (isRtl) goPrev();
        else goNext();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [lightboxOpen, isRtl, goPrev, goNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.targetTouches[0].clientX);
    setTouchEndX(null);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (touchStartX === null || touchEndX === null) return;
    const delta = touchStartX - touchEndX;
    if (delta > 40) {
      if (isRtl) goPrev();
      else goNext();
    } else if (delta < -40) {
      if (isRtl) goNext();
      else goPrev();
    }
    setTouchStartX(null);
    setTouchEndX(null);
  };

  return (
    <div className="flex flex-col gap-3 w-full min-w-0 max-w-full">
      {/* Main Image Viewport — Touch swipeable + Click-to-Zoom */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="group relative w-full h-[320px] sm:h-[380px] lg:h-[440px] bg-[#F4F5F7] border border-neutral-200/70 rounded-3xl flex items-center justify-center overflow-hidden p-4 sm:p-6 shadow-2xs select-none"
      >
        {activeImage ? (
          <>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={t("zoomImage")}
              className="relative w-full h-full cursor-zoom-in focus:outline-none"
            >
              <Image
                src={getOptimizedImageUrl(activeImage, "detail")}
                alt={currentImg?.displayAltText || productName}
                fill
                priority
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 40vw"
                className="object-contain p-3 sm:p-4 mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>

            {/* Subtle Zoom Trigger Badge */}
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={t("zoomImage")}
              className="absolute top-3 end-3 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-neutral-200/80 text-neutral-600 hover:text-[#8A1538] flex items-center justify-center shadow-xs transition-all cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-neutral-300">
            <span className="text-5xl">📱</span>
            <span className="text-xs text-neutral-400 mt-2 font-medium">{t("noImageAvailable")}</span>
          </div>
        )}

        {/* Prev / Next Navigation Arrows (when multiple images) */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              aria-label={t("previousImage")}
              className="absolute start-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 hover:bg-white border border-neutral-200/80 text-neutral-700 hover:text-[#8A1538] flex items-center justify-center shadow-sm sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              aria-label={t("nextImage")}
              className="absolute end-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 hover:bg-white border border-neutral-200/80 text-neutral-700 hover:text-[#8A1538] flex items-center justify-center shadow-sm sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>

            {/* Image Counter Pill */}
            <span
              dir="ltr"
              className="absolute bottom-3 start-3 z-10 px-2.5 py-1 rounded-full bg-neutral-900/75 text-white text-[10px] font-bold tracking-wider backdrop-blur-xs"
            >
              {safeIdx + 1} / {total}
            </span>
          </>
        )}
      </div>

      {/* Thumbnails Row — Smooth horizontal swipe on mobile */}
      {total > 1 && (
        <div className="w-full min-w-0 max-w-full overflow-hidden">
          <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar py-1 w-full max-w-full scroll-smooth touch-pan-x overscroll-x-contain">
            {resolvedImages.map((img, idx) => (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#F4F5F7] border p-1.5 shrink-0 overflow-hidden transition-all cursor-pointer ${
                  safeIdx === idx
                    ? "border-[#8A1538] ring-2 ring-[#8A1538]/20 shadow-xs scale-102"
                    : "border-neutral-200 hover:border-neutral-300 opacity-75 hover:opacity-100"
                }`}
              >
                <Image
                  src={getOptimizedImageUrl(img.image_url, "thumb")}
                  alt={img.displayAltText || t("thumbnailAlt", { product: productName, index: idx + 1 })}
                  fill
                  sizes="64px"
                  className="object-contain p-1 mix-blend-multiply"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Fullscreen Tap-to-Zoom Lightbox Modal */}
      {lightboxOpen && activeImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8 animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-label={productName}
          onClick={() => setLightboxOpen(false)}
        >
          {/* Top Bar */}
          <div
            className="w-full max-w-4xl flex items-center justify-between text-white mb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs sm:text-sm font-bold truncate pe-4">{productName}</span>
            <div className="flex items-center gap-3 shrink-0">
              {total > 1 && (
                <span dir="ltr" className="text-xs font-mono text-white/75">
                  {safeIdx + 1} / {total}
                </span>
              )}
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label={t("closeZoom")}
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* High-Res Image Container */}
          <div
            className="relative w-full max-w-3xl h-[65vh] sm:h-[72vh] rounded-3xl bg-white overflow-hidden flex items-center justify-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <Image
              src={getOptimizedImageUrl(activeImage, "detail")}
              alt={currentImg?.displayAltText || productName}
              fill
              sizes="(max-width: 768px) 95vw, 768px"
              className="object-contain p-4 sm:p-8"
            />

            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={t("previousImage")}
                  className="absolute start-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-neutral-900/75 hover:bg-neutral-900 text-white flex items-center justify-center shadow-lg transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={t("nextImage")}
                  className="absolute end-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-neutral-900/75 hover:bg-neutral-900 text-white flex items-center justify-center shadow-lg transition-all cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 rtl:rotate-180" />
                </button>
              </>
            )}
          </div>

          {/* Lightbox Thumbnail Strip */}
          {total > 1 && (
            <div
              className="mt-4 flex items-center gap-2 overflow-x-auto max-w-full py-1 px-2"
              onClick={(e) => e.stopPropagation()}
            >
              {resolvedImages.map((img, idx) => (
                <button
                  key={`lb-${img.id || idx}`}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    safeIdx === idx
                      ? "border-[#FFE01B] scale-105 shadow-md"
                      : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={getOptimizedImageUrl(img.image_url, "thumb")}
                    alt={img.displayAltText || productName}
                    fill
                    sizes="56px"
                    className="object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
