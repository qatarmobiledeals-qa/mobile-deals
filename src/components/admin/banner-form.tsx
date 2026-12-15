"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  createBannerAction,
  updateBannerAction,
} from "@/app/actions/admin";
import { ImageUploader } from "@/components/admin/image-uploader";
import { Banner } from "@/types/database";
import Image from "next/image";
import {
  Plus,
  Edit2,
  X,
  Loader2,
  Image as ImageIcon,
  Link2,
  Sliders,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Languages,
  Sparkles,
  Monitor,
  Smartphone,
  Eye,
  Eraser,
  Search,
  Package,
  Layers,
  Tag,
} from "lucide-react";

export interface BannerLinkOption {
  id: string;
  name: string;
  slug: string;
  meta?: string;
}

type LinkMode =
  | "none"
  | "product"
  | "category"
  | "brand"
  | "service_enquiry"
  | "deals"
  | "categories"
  | "products"
  | "custom";

function detectLinkMode(link: string): LinkMode {
  const trimmed = link.trim();
  if (!trimmed) return "none";
  if (trimmed === "/service-enquiry") return "service_enquiry";
  if (trimmed === "/#deals") return "deals";
  if (trimmed === "/#categories") return "categories";
  if (trimmed === "/products" || trimmed === "/shop") return "products";
  if (trimmed.startsWith("/products/") && trimmed.length > "/products/".length) {
    return "product";
  }
  if (trimmed.startsWith("/categories/") && trimmed.length > "/categories/".length) {
    return "category";
  }
  if (trimmed.startsWith("/shop?brand=")) {
    return "brand";
  }
  return "custom";
}

export function BannerForm({
  banner,
  trigger,
  products = [],
  categories = [],
  brands = [],
}: {
  banner?: Banner;
  trigger?: React.ReactNode;
  products?: BannerLinkOption[];
  categories?: BannerLinkOption[];
  brands?: BannerLinkOption[];
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prevent background page from scrolling while modal is open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  const isEditing = Boolean(banner?.id);

  // Form State
  const [title, setTitle] = useState(banner?.title || "");
  const [titleAr, setTitleAr] = useState(banner?.title_ar || "");
  const [highlightedText, setHighlightedText] = useState(
    banner?.highlighted_text || ""
  );
  const [highlightedTextAr, setHighlightedTextAr] = useState(
    banner?.highlighted_text_ar || ""
  );
  const [description, setDescription] = useState(
    banner?.description || ""
  );
  const [descriptionAr, setDescriptionAr] = useState(
    banner?.description_ar || ""
  );
  const [primaryCtaText, setPrimaryCtaText] = useState(
    banner?.primary_cta_text || ""
  );
  const [primaryCtaTextAr, setPrimaryCtaTextAr] = useState(
    banner?.primary_cta_text_ar || ""
  );
  const [primaryCtaLink, setPrimaryCtaLink] = useState(
    banner?.primary_cta_link || ""
  );
  const [secondaryCtaText, setSecondaryCtaText] = useState(
    banner?.secondary_cta_text || ""
  );
  const [secondaryCtaTextAr, setSecondaryCtaTextAr] = useState(
    banner?.secondary_cta_text_ar || ""
  );
  const [secondaryCtaLink, setSecondaryCtaLink] = useState(
    banner?.secondary_cta_link || ""
  );
  const [desktopImageUrl, setDesktopImageUrl] = useState(
    banner?.desktop_image_url || ""
  );
  const [desktopPublicId, setDesktopPublicId] = useState<string | null>(
    banner?.cloudinary_public_id || null
  );
  const [mobileImageUrl, setMobileImageUrl] = useState(
    banner?.mobile_image_url || ""
  );
  const [displayOrder, setDisplayOrder] = useState(
    String(banner?.display_order ?? 1)
  );
  const [isActive, setIsActive] = useState(banner?.is_active ?? true);

  // Live Preview & Image Dimension Checker State
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(null);

  // Searchable Destination Picker State (Product / Category / Brand)
  const [linkMode, setLinkMode] = useState<LinkMode>(() =>
    detectLinkMode(banner?.primary_cta_link || "")
  );
  const [targetSearch, setTargetSearch] = useState("");

  const hasAnyOverlay = Boolean(
    title.trim() ||
      titleAr.trim() ||
      highlightedText.trim() ||
      highlightedTextAr.trim() ||
      description.trim() ||
      descriptionAr.trim() ||
      primaryCtaText.trim() ||
      primaryCtaTextAr.trim() ||
      secondaryCtaText.trim() ||
      secondaryCtaTextAr.trim()
  );

  const handleClearOverlaysForPosterMode = () => {
    setTitle("");
    setTitleAr("");
    setHighlightedText("");
    setHighlightedTextAr("");
    setDescription("");
    setDescriptionAr("");
    setPrimaryCtaText("");
    setPrimaryCtaTextAr("");
    setSecondaryCtaText("");
    setSecondaryCtaTextAr("");
  };

  const activePreviewImage =
    previewMode === "mobile" && mobileImageUrl.trim()
      ? mobileImageUrl.trim()
      : desktopImageUrl.trim();

  const imageRatio =
    naturalDims && naturalDims.h > 0 ? naturalDims.w / naturalDims.h : null;
  const isRatioWarning =
    previewMode === "desktop" && imageRatio !== null && imageRatio < 2.1;

  const openModal = () => {
    setTitle(banner?.title || "");
    setTitleAr(banner?.title_ar || "");
    setHighlightedText(banner?.highlighted_text || "");
    setHighlightedTextAr(banner?.highlighted_text_ar || "");
    setDescription(banner?.description || "");
    setDescriptionAr(banner?.description_ar || "");
    setPrimaryCtaText(banner?.primary_cta_text || "");
    setPrimaryCtaTextAr(banner?.primary_cta_text_ar || "");
    setPrimaryCtaLink(banner?.primary_cta_link || "");
    setSecondaryCtaText(banner?.secondary_cta_text || "");
    setSecondaryCtaTextAr(banner?.secondary_cta_text_ar || "");
    setSecondaryCtaLink(banner?.secondary_cta_link || "");
    setDesktopImageUrl(banner?.desktop_image_url || "");
    setDesktopPublicId(banner?.cloudinary_public_id || null);
    setMobileImageUrl(banner?.mobile_image_url || "");
    setDisplayOrder(String(banner?.display_order ?? 1));
    setIsActive(banner?.is_active ?? true);
    setPreviewMode("desktop");
    setNaturalDims(null);
    setLinkMode(detectLinkMode(banner?.primary_cta_link || ""));
    setTargetSearch("");
    setError(null);
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desktopImageUrl.trim()) {
      setError("Please upload or provide a banner background image.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const bannerData = {
        title: title.trim(),
        title_ar: titleAr.trim() || null,
        highlighted_text: highlightedText?.trim() || null,
        highlighted_text_ar: highlightedTextAr?.trim() || null,
        description: description?.trim() || null,
        description_ar: descriptionAr?.trim() || null,
        primary_cta_text: primaryCtaText?.trim() || null,
        primary_cta_text_ar: primaryCtaTextAr?.trim() || null,
        primary_cta_link: primaryCtaLink?.trim() || null,
        secondary_cta_text: secondaryCtaText?.trim() || null,
        secondary_cta_text_ar: secondaryCtaTextAr?.trim() || null,
        secondary_cta_link: secondaryCtaLink?.trim() || null,
        desktop_image_url: desktopImageUrl.trim(),
        mobile_image_url: mobileImageUrl?.trim() || null,
        cloudinary_public_id: desktopPublicId,
        position: "hero",
        display_order: parseInt(displayOrder) || 1,
        is_active: isActive,
      };

      let res;
      if (isEditing && banner?.id) {
        res = await updateBannerAction(banner.id, bannerData);
      } else {
        res = await createBannerAction(bannerData);
      }

      if (!res.success) {
        throw new Error(res.error || "Failed to save banner.");
      }

      setIsOpen(false);
      router.refresh();
    } catch (err: unknown) {
      setError((err as Error).message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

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
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8A1538] hover:bg-[#6c102c] text-white text-xs font-bold rounded-xl shadow-md transition-all hover:scale-102 active:scale-98 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Hero Banner</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 lg:p-8 overflow-y-auto animate-fade-in">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-[95vw] max-w-6xl my-auto flex flex-col shadow-2xl overflow-hidden text-neutral-100 max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-6 py-5 sm:px-8 sm:py-6 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/90 sticky top-0 z-20">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-2xl bg-[#8A1538]/20 text-[#ff4b77] border border-[#8A1538]/30">
                  {isEditing ? <Edit2 className="w-6 h-6" /> : <ImageIcon className="w-6 h-6" />}
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                    {isEditing ? "Edit Hero Banner" : "Create New Hero Banner"}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                    Configure your high-impact homepage banner graphic, text overlays, and interactive call-to-actions.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2.5 rounded-xl bg-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-700 transition-colors cursor-pointer"
                title="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error message */}
            {error && (
              <div className="mx-6 sm:mx-8 mt-5 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Form Body - Live Preview + 2-Column Wide Desktop Workspace */}
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 overflow-y-auto flex-1 text-xs space-y-6">
              {/* LIVE STOREFRONT BANNER PREVIEW */}
              <div className="p-4 sm:p-5 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#ff4b77]" />
                    <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                      Live Storefront Preview
                    </h3>
                    {naturalDims && (
                      <span className="px-2 py-0.5 rounded-md bg-neutral-900 border border-neutral-800 text-[10px] font-mono text-neutral-400">
                        {naturalDims.w} × {naturalDims.h}px
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {hasAnyOverlay && (
                      <button
                        type="button"
                        onClick={handleClearOverlaysForPosterMode}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[11px] font-bold transition-colors cursor-pointer"
                        title="Remove Title, Tag, Description & Buttons so a pre-designed poster graphic stays 100% clean and clickable"
                      >
                        <Eraser className="w-3.5 h-3.5" />
                        <span>Clean Poster Mode (Clear Text)</span>
                      </button>
                    )}

                    <div className="inline-flex p-0.5 rounded-lg bg-neutral-900 border border-neutral-800">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewMode("desktop");
                          setNaturalDims(null);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          previewMode === "desktop"
                            ? "bg-[#8A1538] text-white"
                            : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        <Monitor className="w-3 h-3" />
                        <span>Desktop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewMode("mobile");
                          setNaturalDims(null);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          previewMode === "mobile"
                            ? "bg-[#8A1538] text-white"
                            : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        <Smartphone className="w-3 h-3" />
                        <span>Mobile</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Aspect-Matched Preview Stage */}
                <div className="flex justify-center">
                  <div
                    className={`relative overflow-hidden rounded-2xl bg-neutral-900 border border-neutral-800 w-full transition-all ${
                      previewMode === "desktop"
                        ? "aspect-[1400/420] max-h-[260px]"
                        : "max-w-[360px] aspect-[2/1]"
                    }`}
                  >
                    {activePreviewImage ? (
                      <>
                        <Image
                          src={activePreviewImage}
                          alt={title || "Banner preview"}
                          fill
                          unoptimized
                          onLoad={(e) => {
                            const img = e.currentTarget;
                            if (img.naturalWidth && img.naturalHeight) {
                              setNaturalDims({ w: img.naturalWidth, h: img.naturalHeight });
                            }
                          }}
                          className="object-cover object-center"
                        />

                        {(title.trim() || description.trim()) && (
                          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent z-10 pointer-events-none" />
                        )}

                        {(title.trim() || highlightedText.trim() || description.trim()) && (
                          <div className="relative z-20 h-full flex flex-col justify-center px-5 sm:px-8 pb-8 max-w-lg space-y-1.5">
                            {highlightedText.trim() && (
                              <span className="inline-flex w-fit px-2.5 py-0.5 rounded-full bg-black/60 border border-white/20 text-amber-400 text-[10px] font-black uppercase tracking-wider">
                                {highlightedText}
                              </span>
                            )}
                            {title.trim() && (
                              <p className="text-base sm:text-2xl font-black text-white leading-tight drop-shadow">
                                {title}
                              </p>
                            )}
                            {description.trim() && (
                              <p className="text-[11px] sm:text-xs text-neutral-200 line-clamp-2 drop-shadow">
                                {description}
                              </p>
                            )}
                          </div>
                        )}

                        {(primaryCtaText.trim() || secondaryCtaText.trim()) && (
                          <div className="absolute bottom-3 start-5 sm:start-8 z-20 flex items-center gap-2">
                            {primaryCtaText.trim() && (
                              <span className="px-3.5 py-1.5 rounded-full bg-[#8A1538] text-white text-[10px] sm:text-xs font-bold shadow">
                                {primaryCtaText} →
                              </span>
                            )}
                            {secondaryCtaText.trim() && (
                              <span className="px-3.5 py-1.5 rounded-full bg-[#25D366] text-white text-[10px] sm:text-xs font-bold shadow">
                                {secondaryCtaText}
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-neutral-500 p-4 text-center">
                        <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
                        <p className="font-semibold text-neutral-400">
                          Upload a Desktop Banner Image below to preview exact storefront framing
                        </p>
                        <p className="text-[11px] text-neutral-500 mt-0.5">
                          Best size: 1400 × 420 px wide landscape (crop out any black screenshot bars)
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Smart Quality / Poster Guidance Alerts */}
                {isRatioWarning && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Aspect Ratio Tip:</strong> This image is{" "}
                      <span className="font-mono">{naturalDims?.w}×{naturalDims?.h}px</span> (taller than the wide banner frame). Crop tightly to ~<strong>1400 × 420 px</strong> without black top/bottom bars for a sharp edge-to-edge display.
                    </span>
                  </div>
                )}

                <p className="text-[11px] text-neutral-400 leading-relaxed">
                  💡 <strong>Poster Graphic vs. Background Photo:</strong> If your banner artwork <em>already</em> has product prices &amp; promo text printed on it, click <strong>Clean Poster Mode (Clear Text)</strong> and only keep the <strong>Destination Link</strong> — the whole banner stays crystal clear and clickable with zero text overlap.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column (6 cols): Visual Graphics & Ordering */}
                <div className="lg:col-span-6 space-y-6">
                  {/* SECTION 1: Banner Images */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-5">
                    <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-[#ff4b77]" />
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                          1. Banner Media (Desktop &amp; Mobile)
                        </h3>
                      </div>
                      <span className="text-[11px] text-neutral-500">Cloudinary HD</span>
                    </div>

                    <div className="space-y-4">
                      {/* Desktop Banner Image */}
                      <div className="space-y-2">
                        <label className="font-semibold text-neutral-200 block text-xs">
                          Main Desktop Banner Image *
                        </label>
                        <ImageUploader
                          value={desktopImageUrl}
                          onChange={(url, publicId) => {
                            setDesktopImageUrl(url);
                            if (publicId) setDesktopPublicId(publicId);
                          }}
                          label="Upload Desktop Banner"
                          folder="mobile-deals/banners"
                          compress={false}
                        />
                        <p className="text-[11px] text-emerald-400/90 font-medium">
                          ✨ Full Clarity HD: Banner is uploaded at original 100% resolution with zero compression.
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          Recommended: <strong className="text-neutral-300">1400 × 420 px</strong> (or ~16:5 wide landscape). Crop tightly to artwork edges with no black top/bottom bars.
                        </p>
                      </div>

                      {/* Mobile Banner Image */}
                      <div className="space-y-2 pt-2 border-t border-neutral-800/60">
                        <label className="font-semibold text-neutral-200 block text-xs">
                          Mobile Banner Image (Optional)
                        </label>
                        <ImageUploader
                          value={mobileImageUrl}
                          onChange={(url) => setMobileImageUrl(url)}
                          label="Upload Mobile Banner (Optional)"
                          folder="mobile-deals/banners"
                          compress={false}
                        />
                        <p className="text-[11px] text-emerald-400/90 font-medium">
                          ✨ Full Clarity HD: Mobile banner is uploaded at original 100% resolution with zero compression.
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          Recommended: <strong className="text-neutral-300">800 × 400 px</strong> (2:1 landscape). Optimizes display and loading speed on mobile devices.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Ordering & Status */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-5">
                    <div className="flex items-center gap-2 border-b border-neutral-800/80 pb-3">
                      <Sliders className="w-4 h-4 text-purple-400" />
                      <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                        2. Sequence &amp; Visibility Status
                      </h3>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="font-semibold text-neutral-300 block text-xs">
                          Display Sequence (Order Number)
                        </label>
                        <input
                          type="number"
                          value={displayOrder}
                          onChange={(e) => setDisplayOrder(e.target.value)}
                          placeholder="1"
                          className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white font-mono focus:outline-none focus:border-[#8A1538] text-xs sm:text-sm"
                        />
                        <p className="text-[11px] text-neutral-500">
                          Banners with lower numbers appear first in the carousel.
                        </p>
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
                            <span>Active Banner (Show on Homepage Hero Slider)</span>
                          </span>
                          <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                            Uncheck to immediately hide this banner from customers without deleting it.
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Right Column (6 cols): Copy & Call to Action */}
                <div className="lg:col-span-6 space-y-6">
                  {/* SECTION 2: Text Overlays */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-5">
                    <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                          3. Text Overlays (Optional)
                        </h3>
                      </div>
                      <span className="text-[11px] text-neutral-500">
                        Leave blank for clean graphic banner
                      </span>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2 space-y-1.5">
                          <label className="font-semibold text-neutral-300 block text-xs">
                            Main Headline Title
                          </label>
                          <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. Latest Tech Deals in Qatar"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="font-semibold text-neutral-300 block text-xs">
                            Badge / Tag Text
                          </label>
                          <input
                            type="text"
                            value={highlightedText}
                            onChange={(e) => setHighlightedText(e.target.value)}
                            placeholder="e.g. Special Offer"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-semibold text-neutral-300 block text-xs">
                          Description / Subtitle
                        </label>
                        <textarea
                          rows={3}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Short promotional subtitle, discount details, or warranty highlights..."
                          className="w-full p-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm resize-y"
                        />
                      </div>
                    </div>
                  </div>

                  {/* SECTION: Arabic Promotional Copy & Buttons */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-5">
                    <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <Languages className="w-4 h-4 text-[#ff4b77]" />
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                          Arabic Promotional Copy (النسخة الإعلانية)
                        </h3>
                      </div>
                      <span className="text-[11px] text-neutral-500 font-normal">Manual translation</span>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2 space-y-1.5">
                          <label className="font-semibold text-neutral-300 flex items-center justify-between text-xs">
                            <span>Arabic Headline Title (العنوان الرئيسي)</span>
                            <span className="text-[10px] text-neutral-500 font-mono">RTL</span>
                          </label>
                          <input
                            type="text"
                            dir="rtl"
                            value={titleAr}
                            onChange={(e) => setTitleAr(e.target.value)}
                            placeholder="مثال: أحدث عروض الهواتف الذكية في قطر"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm text-right"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="font-semibold text-neutral-300 flex items-center justify-between text-xs">
                            <span>Arabic Badge (شارة العرض)</span>
                            <span className="text-[10px] text-neutral-500 font-mono">RTL</span>
                          </label>
                          <input
                            type="text"
                            dir="rtl"
                            value={highlightedTextAr}
                            onChange={(e) => setHighlightedTextAr(e.target.value)}
                            placeholder="مثال: عرض خاص"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm text-right"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-semibold text-neutral-300 flex items-center justify-between text-xs">
                          <span>Arabic Description / Subtitle (الوصف الترويجي)</span>
                          <span className="text-[10px] text-neutral-500 font-mono">RTL</span>
                        </label>
                        <textarea
                          rows={3}
                          dir="rtl"
                          value={descriptionAr}
                          onChange={(e) => setDescriptionAr(e.target.value)}
                          placeholder="وصف ترويجي قصير، تفاصيل الخصومات، أو مميزات الضمان..."
                          className="w-full p-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm resize-y text-right"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-800/60">
                        <div className="space-y-1.5">
                          <label className="font-semibold text-neutral-300 flex items-center justify-between text-xs">
                            <span>Arabic Primary Button (نص الزر الأساسي)</span>
                            <span className="text-[10px] text-neutral-500 font-mono">RTL</span>
                          </label>
                          <input
                            type="text"
                            dir="rtl"
                            value={primaryCtaTextAr}
                            onChange={(e) => setPrimaryCtaTextAr(e.target.value)}
                            placeholder="مثال: تسوق الآن"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm text-right"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="font-semibold text-neutral-300 flex items-center justify-between text-xs">
                            <span>Arabic Secondary Button (الزر الثانوي)</span>
                            <span className="text-[10px] text-neutral-500 font-mono">RTL</span>
                          </label>
                          <input
                            type="text"
                            dir="rtl"
                            value={secondaryCtaTextAr}
                            onChange={(e) => setSecondaryCtaTextAr(e.target.value)}
                            placeholder="مثال: استكشف المزيد"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm text-right"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 3: Action Buttons & Destination Links */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-5">
                    <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-emerald-400" />
                        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-200">
                          4. Call to Action &amp; Destination Link
                        </h3>
                      </div>
                      <span className="text-[11px] text-neutral-500">
                        Interactive CTA &amp; Navigation
                      </span>
                    </div>

                    <div className="space-y-4">
                      {/* Action Type Preset Selector */}
                      <div className="space-y-1.5">
                        <label className="font-semibold text-neutral-300 block text-xs">
                          Action Type / Quick Destination Preset
                        </label>
                        <select
                          value={linkMode}
                          onChange={(e) => {
                            const val = e.target.value as LinkMode;
                            setLinkMode(val);
                            setTargetSearch("");
                            if (val === "service_enquiry") {
                              setPrimaryCtaLink("/service-enquiry");
                            } else if (val === "deals") {
                              setPrimaryCtaLink("/#deals");
                            } else if (val === "categories") {
                              setPrimaryCtaLink("/#categories");
                            } else if (val === "products") {
                              setPrimaryCtaLink("/shop");
                            } else if (val === "none") {
                              setPrimaryCtaLink("");
                              setPrimaryCtaText("");
                            } else if (val === "product" || val === "category" || val === "brand") {
                              // Keep existing link if it already matches this mode; otherwise let user pick below
                              if (detectLinkMode(primaryCtaLink) !== val) {
                                setPrimaryCtaLink("");
                              }
                            }
                          }}
                          className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm cursor-pointer"
                        >
                          <option value="none">No Action / Pure Graphic Banner</option>
                          <option value="product">📱 Specific Product (Search &amp; Select)</option>
                          <option value="category">📂 Specific Category (Search &amp; Select)</option>
                          <option value="brand">🏷️ Specific Brand (Search &amp; Select)</option>
                          <option value="deals">🔥 Best Deals Section (/#deals)</option>
                          <option value="categories">📦 Categories Section (/#categories)</option>
                          <option value="products">🛍️ All Products Catalog (/shop)</option>
                          <option value="service_enquiry">🛠️ Service Enquiry Form (/service-enquiry)</option>
                          <option value="custom">🔗 Custom Link / External URL</option>
                        </select>
                      </div>

                      {/* Searchable Product / Category / Brand Picker */}
                      {(linkMode === "product" || linkMode === "category" || linkMode === "brand") && (() => {
                        const sourceList =
                          linkMode === "product"
                            ? products
                            : linkMode === "category"
                            ? categories
                            : brands;
                        const query = targetSearch.trim().toLowerCase();
                        const filteredOptions = query
                          ? sourceList.filter(
                              (opt) =>
                                opt.name.toLowerCase().includes(query) ||
                                opt.slug.toLowerCase().includes(query)
                            )
                          : sourceList;

                        const buildHref = (slug: string) =>
                          linkMode === "product"
                            ? `/products/${slug}`
                            : linkMode === "category"
                            ? `/categories/${slug}`
                            : `/shop?brand=${encodeURIComponent(slug)}`;

                        const selectedOption = sourceList.find(
                          (opt) => buildHref(opt.slug) === primaryCtaLink.trim()
                        );

                        const IconComp =
                          linkMode === "product"
                            ? Package
                            : linkMode === "category"
                            ? Layers
                            : Tag;

                        const modeLabel =
                          linkMode === "product"
                            ? "Product"
                            : linkMode === "category"
                            ? "Category"
                            : "Brand";

                        return (
                          <div className="p-3.5 rounded-xl bg-neutral-900/90 border border-neutral-800 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-neutral-300 inline-flex items-center gap-1.5">
                                <IconComp className="w-3.5 h-3.5 text-[#ff4b77]" />
                                <span>Search &amp; Select {modeLabel} ({sourceList.length})</span>
                              </span>
                              {selectedOption && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold truncate max-w-[190px]">
                                  ✓ {selectedOption.name}
                                </span>
                              )}
                            </div>

                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                value={targetSearch}
                                onChange={(e) => setTargetSearch(e.target.value)}
                                placeholder={`Type to search ${modeLabel.toLowerCase()} name...`}
                                className="w-full h-9 pl-8 pr-8 rounded-lg bg-neutral-950 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] text-xs"
                              />
                              {targetSearch && (
                                <button
                                  type="button"
                                  onClick={() => setTargetSearch("")}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="max-h-44 overflow-y-auto rounded-lg border border-neutral-800/80 bg-neutral-950 divide-y divide-neutral-800/60">
                              {filteredOptions.length === 0 ? (
                                <p className="p-3 text-center text-[11px] text-neutral-500">
                                  No matching {modeLabel.toLowerCase()} found.
                                </p>
                              ) : (
                                filteredOptions.slice(0, 40).map((opt) => {
                                  const href = buildHref(opt.slug);
                                  const isPicked = primaryCtaLink.trim() === href;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => setPrimaryCtaLink(href)}
                                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                        isPicked
                                          ? "bg-[#8A1538]/25 text-white"
                                          : "hover:bg-neutral-900 text-neutral-300"
                                      }`}
                                    >
                                      <div className="min-w-0">
                                        <span className="font-semibold text-xs block truncate">
                                          {opt.name}
                                        </span>
                                        <span className="text-[10px] text-neutral-500 font-mono block truncate">
                                          {href}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        {opt.meta && (
                                          <span className="text-[10px] font-mono font-bold text-amber-300">
                                            {opt.meta}
                                          </span>
                                        )}
                                        {isPicked && (
                                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                        )}
                                      </div>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Button text & destination url grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="font-semibold text-neutral-300 block text-xs">
                            Button Label Text (Optional)
                          </label>
                          <input
                            type="text"
                            value={primaryCtaText}
                            onChange={(e) => setPrimaryCtaText(e.target.value)}
                            placeholder="e.g. Service Enquiry or Shop Now"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="font-semibold text-neutral-300 block text-xs">
                            Target Destination URL
                          </label>
                          <input
                            type="text"
                            value={primaryCtaLink}
                            onChange={(e) => setPrimaryCtaLink(e.target.value)}
                            placeholder="e.g. /service-enquiry or /#deals"
                            className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538] text-xs sm:text-sm font-mono"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-semibold text-neutral-300 block text-xs">
                          Secondary WhatsApp Action Text (Optional)
                        </label>
                        <input
                          type="text"
                          value={secondaryCtaText}
                          onChange={(e) => setSecondaryCtaText(e.target.value)}
                          placeholder="e.g. Order on WhatsApp"
                          className="w-full h-11 px-4 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#8A1538] text-xs sm:text-sm"
                        />
                      </div>

                      <p className="text-[11px] text-neutral-500 italic bg-neutral-900/60 p-3 rounded-xl border border-neutral-800/60">
                        💡 <strong>Tip:</strong> If Button Text is provided, an interactive CTA button will be placed on the banner. If Button Text is empty but a Destination URL is set, the whole banner image acts as a clickable link.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Actions Footer */}
              <div className="mt-6 pt-5 border-t border-neutral-800 flex items-center justify-end gap-3 sticky bottom-0 bg-neutral-900 py-3 z-10">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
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
                  <span>{isEditing ? "Save Changes" : "Publish Banner"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
