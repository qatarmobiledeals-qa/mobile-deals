"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createBrandAction, updateBrandAction } from "@/app/actions/admin";
import { Brand } from "@/types/database";
import { ImageUploader } from "./image-uploader";
import {
  BRAND_BG_PRESETS,
  normalizeHexColor,
  resolveBrandCircleStyle,
} from "@/lib/brand-style";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import {
  Plus,
  Edit2,
  X,
  Loader2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Building2,
  Sliders,
  Palette,
} from "lucide-react";

export function BrandForm({
  brand,
  trigger,
}: {
  brand?: Brand;
  trigger?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prevent background page from scrolling while modal is open
  useEffect(() => {
    if (open) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [open]);

  const isEditing = Boolean(brand?.id);

  const [name, setName] = useState(brand?.name || "");
  const [nameAr, setNameAr] = useState(brand?.name_ar || "");
  const [slug, setSlug] = useState(brand?.slug || "");
  const [logoUrl, setLogoUrl] = useState(brand?.logo_url || "");
  const [displayOrder, setDisplayOrder] = useState(String(brand?.display_order ?? 0));
  const [bgColor, setBgColor] = useState(brand?.bg_color || "");
  const [isActive, setIsActive] = useState(brand?.is_active ?? true);

  const openModal = () => {
    setName(brand?.name || "");
    setNameAr(brand?.name_ar || "");
    setSlug(brand?.slug || "");
    setLogoUrl(brand?.logo_url || "");
    setDisplayOrder(String(brand?.display_order ?? 0));
    setBgColor(brand?.bg_color || "");
    setIsActive(brand?.is_active ?? true);
    setError(null);
    setOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEditing) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .replace(/[\s_-]+/g, "-")
          .replace(/^-+|-+$/g, "")
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!name.trim()) throw new Error("Brand name is required.");
      if (!slug.trim()) throw new Error("Brand slug is required.");

      const parsedOrder = Number.parseInt(displayOrder, 10);
      const safeOrder = Number.isNaN(parsedOrder) ? 0 : parsedOrder;
      const safeBgColor = normalizeHexColor(bgColor);

      const payload = {
        name,
        name_ar: nameAr.trim() || null,
        slug,
        logo_url: logoUrl.trim() || null,
        display_order: safeOrder,
        bg_color: safeBgColor,
        is_active: isActive,
      };

      const res =
        isEditing && brand?.id
          ? await updateBrandAction(brand.id, payload)
          : await createBrandAction(payload);

      if (!res.success) {
        throw new Error(res.error || "Failed to save brand.");
      }

      setOpen(false);
      router.refresh();
    } catch (err: unknown) {
      setError((err as Error).message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const hasExplicitBg = Boolean(normalizeHexColor(bgColor));
  const previewIsSvg = logoUrl.toLowerCase().endsWith(".svg");
  const previewUseFullBleed = Boolean(logoUrl) && !hasExplicitBg && !previewIsSvg;
  const previewImgSrc = logoUrl
    ? previewUseFullBleed
      ? getOptimizedImageUrl(logoUrl, "circle")
      : logoUrl
    : "";

  const previewStyle = resolveBrandCircleStyle({
    name: name || "Brand",
    slug: slug || "brand",
    logo_url: logoUrl || null,
    bg_color: normalizeHexColor(bgColor),
  });

  return (
    <>
      {trigger ? (
        <div onClick={openModal} className="cursor-pointer">
          {trigger}
        </div>
      ) : (
        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8A1538] hover:bg-[#6c102c] text-white font-bold text-xs transition-all hover:scale-102 active:scale-98 shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Brand</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 lg:p-8 bg-black/85 backdrop-blur-md overflow-y-auto animate-fade-in">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-[94vw] max-w-5xl my-auto flex flex-col shadow-2xl overflow-hidden text-neutral-100 max-h-[92vh]">
            {/* Header */}
            <div className="px-6 py-5 sm:px-8 sm:py-6 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/90 sticky top-0 z-20">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-2xl bg-[#8A1538]/20 text-[#ff4b77] border border-[#8A1538]/30">
                  {isEditing ? <Edit2 className="w-6 h-6" /> : <Building2 className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                    {isEditing ? `Edit Brand "${brand?.name}"` : "Create New Brand"}
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                    Configure brand logo, circle badge color, homepage display order, and catalog visibility.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2.5 rounded-xl bg-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-700 transition-colors cursor-pointer"
                title="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mx-6 sm:mx-8 mt-5 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Form Body - 2-Column Wide Desktop Layout */}
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column (6 cols): Brand Identity, Order & Active Status */}
                <div className="lg:col-span-6 space-y-5">
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-5">
                    <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-[#ff4b77]" />
                        <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                          1. Brand Identity &amp; Order
                        </h4>
                      </div>
                      <span className="text-[11px] text-neutral-500">Storefront taxonomy</span>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="font-semibold text-neutral-300 block text-xs">
                          Brand Name (Latin) *
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => handleNameChange(e.target.value)}
                          placeholder="e.g. Apple, Samsung, Honor, OnePlus"
                          className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-semibold text-neutral-300 flex items-center justify-between text-xs">
                          <span>Arabic Brand Name (Optional - اسم العلامة التجارية)</span>
                          <span className="text-[10px] text-neutral-500 font-mono">RTL</span>
                        </label>
                        <input
                          type="text"
                          dir="rtl"
                          value={nameAr}
                          onChange={(e) => setNameAr(e.target.value)}
                          placeholder="مثال: أبل، سامسونج (اتركه فارغاً للاحتفاظ بالاسم الأصلي)"
                          className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm text-right"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="font-semibold text-neutral-300 block text-xs">
                            URL Slug *
                          </label>
                          <input
                            type="text"
                            required
                            value={slug}
                            onChange={(e) => setSlug(e.target.value)}
                            placeholder="apple"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white font-mono placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="font-semibold text-neutral-300 block text-xs">
                            Display Sequence Order
                          </label>
                          <input
                            type="number"
                            value={displayOrder}
                            onChange={(e) => setDisplayOrder(e.target.value)}
                            placeholder="0"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white font-mono focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-neutral-500">
                        Lower numbers (e.g. 1, 2, 3) appear first in the homepage &amp; shop circular brand strip.
                      </p>
                    </div>
                  </div>

                  {/* Status Toggle Card */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-4">
                    <div className="flex items-center gap-2 border-b border-neutral-800/80 pb-3">
                      <Sliders className="w-4 h-4 text-emerald-400" />
                      <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                        2. Brand Visibility
                      </h4>
                    </div>

                    <label className="flex items-start gap-3 p-4 rounded-xl bg-neutral-900 border border-neutral-800 cursor-pointer hover:border-neutral-700 transition-colors">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        className="w-5 h-5 accent-[#8A1538] rounded cursor-pointer mt-0.5"
                      />
                      <div>
                        <span className="font-bold text-emerald-400 text-xs sm:text-sm flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Active Brand on Homepage &amp; Shop Filters</span>
                        </span>
                        <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                          When active, this brand circle appears in the homepage Shop by Brand strip and catalog filters.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Right Column (6 cols): Official Logo, Circle Color & Live Storefront Preview */}
                <div className="lg:col-span-6 space-y-5">
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-5">
                    <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-purple-400" />
                        <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                          3. Official Brand Logo
                        </h4>
                      </div>
                      <span className="text-[11px] text-neutral-500">Cloudinary CDN</span>
                    </div>

                    <div className="space-y-3">
                      <ImageUploader
                        value={logoUrl}
                        onChange={setLogoUrl}
                        label="Brand Official Logo"
                        folder="mobile-deals/brands"
                        compress={false}
                      />
                      <p className="text-[11px] text-neutral-500">
                        Recommended: Transparent PNG or SVG logo. Uploaded lossless so sharp logo edges stay crisp.
                      </p>
                    </div>
                  </div>

                  {/* Circle Badge Color + Live Storefront Preview */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-5">
                    <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <Palette className="w-4 h-4 text-amber-400" />
                        <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                          4. Circle Badge Color &amp; Live Preview
                        </h4>
                      </div>
                      <span className="text-[11px] text-neutral-500">Storefront card</span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-5">
                      {/* Live Storefront Circle Preview on Light Card */}
                      <div className="shrink-0 flex flex-col items-center justify-center p-4 rounded-2xl bg-white border border-neutral-200 min-w-[132px]">
                        <div
                          className={`relative w-20 h-20 rounded-full overflow-hidden flex items-center justify-center shadow-sm transition-colors ${
                            previewStyle.needsLightBorder ? "ring-1 ring-neutral-200" : "ring-1 ring-black/10"
                          }`}
                          style={{ backgroundColor: previewStyle.bgColor }}
                        >
                          {logoUrl ? (
                            <Image
                              src={previewImgSrc}
                              alt={name || "Brand preview"}
                              fill
                              sizes="80px"
                              className={previewUseFullBleed ? "object-cover" : "object-contain p-3"}
                            />
                          ) : (
                            <span
                              className={`px-2 text-center text-[11px] font-black tracking-tight uppercase leading-tight line-clamp-2 ${
                                previewStyle.isDark ? "text-white" : "text-neutral-900"
                              }`}
                            >
                              {name || "BRAND"}
                            </span>
                          )}
                        </div>
                        <span className="mt-2 text-xs font-semibold text-neutral-800 max-w-[100px] truncate">
                          {name || "Brand Name"}
                        </span>
                      </div>

                      {/* Swatch Picker + Custom Hex */}
                      <div className="flex-1 w-full space-y-3">
                        <div className="flex flex-wrap gap-2">
                          {BRAND_BG_PRESETS.map((preset) => {
                            const isSelected =
                              (preset.value === "" && !bgColor) ||
                              (preset.value !== "" &&
                                normalizeHexColor(bgColor) === normalizeHexColor(preset.value));
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => setBgColor(preset.value)}
                                title={preset.label}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                                  isSelected
                                    ? "border-[#ff4b77] bg-[#8A1538]/20 text-white"
                                    : "border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-600"
                                }`}
                              >
                                {preset.value ? (
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                                    style={{ backgroundColor: preset.value }}
                                  />
                                ) : (
                                  <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                                )}
                                <span>{preset.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={normalizeHexColor(bgColor) || previewStyle.bgColor}
                            onChange={(e) => setBgColor(e.target.value.toUpperCase())}
                            aria-label="Pick custom circle color"
                            className="w-10 h-10 rounded-lg bg-neutral-900 border border-neutral-800 p-1 cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={bgColor}
                            onChange={(e) => setBgColor(e.target.value)}
                            placeholder="Auto (or hex e.g. #1E40AF)"
                            className="flex-1 h-10 px-3 rounded-xl bg-neutral-900 border border-neutral-800 text-white font-mono placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] text-xs"
                          />
                          {bgColor && (
                            <button
                              type="button"
                              onClick={() => setBgColor("")}
                              className="px-3 h-10 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-semibold text-xs cursor-pointer"
                            >
                              Auto
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons Footer */}
              <div className="mt-6 pt-5 border-t border-neutral-800 flex items-center justify-end gap-3 sticky bottom-0 bg-neutral-900 py-3 z-10">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-6 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-8 py-2.5 rounded-xl bg-[#8A1538] hover:bg-[#6c102c] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg disabled:opacity-50 transition-all hover:scale-102 active:scale-98 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isEditing ? "Save Brand Changes" : "Create Brand"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
