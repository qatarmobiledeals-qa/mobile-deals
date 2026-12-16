"use client";

import React, { useState, useEffect, useRef } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { LoyaltyProgramSettings, Product, ProductVariant } from "@/types/database";
import { calculateOrderPoints, DEFAULT_LOYALTY_SETTINGS } from "@/lib/loyalty";
import { resolveProductContent, resolveTextField } from "@/lib/i18n/content-resolver";
import { formatPrice } from "@/lib/formatters";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import { generateProductWhatsAppUrl, generatePreorderWhatsAppUrl, formatWhatsAppNumber } from "@/lib/whatsapp";
import {
  ShoppingCart,
  Truck,
  ShieldCheck,
  Gift,
  CheckCircle2,
  Minus,
  Plus,
  Check,
  AlertCircle,
  Clock,
  Info,
  Heart,
  Share2,
  RefreshCw,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { PointsCoinIcon } from "@/components/ui/points-coin-icon";

interface ProductDetailsClientProps {
  product: Product;
  whatsappNumber?: string;
  currency?: string;
  loyaltyProgram?: LoyaltyProgramSettings;
}

export function ProductDetailsClient({
  product,
  whatsappNumber = "+97455000000",
  currency = "QAR",
  loyaltyProgram,
}: ProductDetailsClientProps) {
  const router = useRouter();
  const locale = useLocale();
  const tProduct = useTranslations("product");
  const { addItem } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [copiedShare, setCopiedShare] = useState(false);
  const [showMobileStickyBar, setShowMobileStickyBar] = useState(false);
  const buyActionsRef = useRef<HTMLDivElement>(null);

  const inWishlist = isInWishlist(product.id);

  // Show sticky mobile buy bar once user scrolls past the primary buy buttons
  useEffect(() => {
    const el = buyActionsRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setShowMobileStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 80);
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const resolvedProduct = resolveProductContent(product, locale);
  const resolvedVariants = resolvedProduct.product_variants;
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    () => {
      if (resolvedVariants.length === 0) return null;
      // Default to the first in-stock variant if available
      const firstInStock = resolvedVariants.find((v) => (v.stock ?? 0) > 0);
      return firstInStock || resolvedVariants[0];
    }
  );
  const resolvedSelectedVariant = selectedVariant
    ? resolvedVariants.find((v) => v.id === selectedVariant.id) ?? resolvedVariants[0] ?? null
    : null;
  const [quantity, setQuantity] = useState(1);
  const [addedToast, setAddedToast] = useState(false);

  // Pre-order flag (default false for normal products)
  const isPreorder = product.specifications?.is_preorder === "true";

  // Stock calculations for currently selected variant or main product
  const currentStock = resolvedSelectedVariant
    ? (resolvedSelectedVariant.stock ?? 0)
    : (product.stock ?? 0);
  const isOutOfStock = !isPreorder && currentStock <= 0;
  const isLowStock = !isPreorder && currentStock > 0 && currentStock <= 5;
  const maxOrderQuantity = isPreorder ? Math.max(10, currentStock) : currentStock;

  const currentPrice = resolvedSelectedVariant?.price ?? product.price;
  const comparePrice = resolvedSelectedVariant?.compare_at_price ?? product.compare_at_price;
  const hasDiscount = comparePrice && comparePrice > currentPrice;
  const discountPercent = hasDiscount
    ? Math.round(((comparePrice - currentPrice) / comparePrice) * 100)
    : 0;

  const primaryImage =
    resolvedProduct.product_images?.find((img) => img.is_primary)?.image_url ||
    resolvedProduct.product_images?.[0]?.image_url ||
    "";

  // Free gift data
  const giftName = resolvedProduct.displayFreeGift?.trim() || "";
  const giftImage = product.specifications?.gift_image?.trim() || "";
  const isGiftEnabled =
    product.specifications?.gift_enabled !== "false" &&
    Boolean(giftName || giftImage);

  // Additional Info (CMS-managed multi-line offers / warranty perks / notes)
  const additionalInfoText = resolveTextField(
    product.specifications?.additional_info,
    product.specifications?.additional_info_ar,
    locale,
    { optional: true }
  ).resolvedValue;
  const additionalInfoLines = additionalInfoText
    ? additionalInfoText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    : [];

  const handleToggleWishlist = () => {
    toggleWishlist(product.id, {
      id: product.id,
      name: product.name,
      name_ar: product.name_ar ?? null,
      slug: product.slug,
      price: currentPrice,
      compare_at_price: comparePrice ?? null,
      imageUrl: primaryImage ? getOptimizedImageUrl(primaryImage, "card") : "",
      brandName: product.brand?.name ?? null,
      brandNameAr: product.brand?.name_ar ?? null,
      stock: product.stock,
    });
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = window.location.href;
    const shareTitle = resolvedProduct.displayName;
    const shareText = `${resolvedProduct.displayName} — ${formatPrice(currentPrice, locale, currency)}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch {
        // User cancelled or share unsupported — fall through to clipboard copy
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2000);
      }
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addItem(
      {
        productId: product.id,
        productName: product.name,
        productNameAr: product.name_ar ?? null,
        productSlug: product.slug,
        variantId: resolvedSelectedVariant?.id,
        variantName: resolvedSelectedVariant?.name ?? null,
        variantNameAr: resolvedSelectedVariant?.name_ar ?? null,
        price: currentPrice,
        imageUrl: primaryImage,
      },
      quantity
    );
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2000);
  };

  const handleBuyWithCOD = () => {
    if (isOutOfStock) return;
    const directItem = {
      productId: product.id,
      productName: product.name,
      productNameAr: product.name_ar ?? null,
      productSlug: product.slug,
      variantId: resolvedSelectedVariant?.id,
      variantName: resolvedSelectedVariant?.name ?? null,
      variantNameAr: resolvedSelectedVariant?.name_ar ?? null,
      price: currentPrice,
      imageUrl: primaryImage,
      quantity: quantity,
    };
    try {
      sessionStorage.setItem("direct_checkout_item", JSON.stringify([directItem]));
    } catch (e) {
      console.warn("Could not save direct checkout item", e);
    }
    router.push("/checkout?direct=1");
  };

  const productEnquiryLabel = `${resolvedProduct.displayName}${
    resolvedSelectedVariant?.displayName ? ` (${resolvedSelectedVariant.displayName})` : ""
  }`;

  const preorderWhatsAppUrl = generatePreorderWhatsAppUrl({
    storeNumber: whatsappNumber,
    productName: resolvedProduct.displayName,
    variantName: resolvedSelectedVariant?.displayName,
    price: currentPrice,
    quantity: quantity,
    currency: currency,
    locale: locale,
  });

  const whatsAppUrl = isPreorder
    ? preorderWhatsAppUrl
    : isOutOfStock
    ? `https://wa.me/${formatWhatsAppNumber(whatsappNumber)}?text=${encodeURIComponent(
        tProduct("stockEnquiryWhatsappMessage", { product: productEnquiryLabel })
      )}`
    : generateProductWhatsAppUrl({
        storeNumber: whatsappNumber,
        productName: resolvedProduct.displayName,
        variantName: resolvedSelectedVariant?.displayName,
        price: currentPrice,
        quantity: quantity,
        currency: currency,
        locale: locale,
      });

  return (
    <div className="flex flex-col gap-5 w-full min-w-0 max-w-full">
      {/* ── Brand + badges row + Save / Share quick actions ── */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center flex-wrap gap-2">
          {resolvedProduct.displayBrandName && (
            <span className="px-2.5 py-1 bg-neutral-100 rounded-lg text-xs font-bold text-neutral-600 uppercase tracking-wider">
              {resolvedProduct.displayBrandName}
            </span>
          )}
          {isPreorder && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#C8102E] text-white rounded-full text-xs font-black uppercase tracking-wider shadow-2xs">
              <Clock className="w-3.5 h-3.5" />
              {tProduct("preOrder")}
            </span>
          )}
          {isGiftEnabled && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200/80 rounded-full text-xs font-black uppercase tracking-wider">
              <Gift className="w-3.5 h-3.5 text-amber-600" />
              {giftName || tProduct("freeGiftBadge")}
            </span>
          )}
          {!isGiftEnabled && resolvedProduct.displayBadgeText && (
            <span className="px-2.5 py-1 bg-rose-50 text-[#8A1538] border border-rose-200/80 rounded-full text-xs font-bold uppercase tracking-wider">
              {resolvedProduct.displayBadgeText}
            </span>
          )}
        </div>

        {/* Save (Wishlist) + Share Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={tProduct("toggleWishlist")}
            aria-pressed={inWishlist}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              inWishlist
                ? "bg-rose-50 border-rose-200 text-[#8A1538]"
                : "bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300 hover:text-[#8A1538]"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${inWishlist ? "fill-current" : ""}`} />
            <span className="hidden sm:inline">
              {inWishlist ? tProduct("saved") : tProduct("saveItem")}
            </span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label={tProduct("share")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              copiedShare
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900"
            }`}
          >
            {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">
              {copiedShare ? tProduct("copiedLink") : tProduct("share")}
            </span>
          </button>
        </div>
      </div>

      {/* ── Product name + short description ── */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight leading-tight">
          {resolvedProduct.displayName}
        </h1>
        {resolvedProduct.displayShortDescription && (
          <p className="text-sm text-neutral-500 mt-2 leading-relaxed">
            {resolvedProduct.displayShortDescription}
          </p>
        )}
      </div>

      {/* ── Pricing & Stock block ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-neutral-50 border border-neutral-200/60">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-3xl sm:text-4xl font-black text-[#8A1538] tracking-tight">
            {formatPrice(currentPrice, locale, currency)}
          </span>
          {hasDiscount && (
            <>
              <span className="text-base text-neutral-400 line-through">
                {formatPrice(comparePrice, locale, currency)}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                {tProduct("savePercent", { percent: discountPercent })}
              </span>
            </>
          )}
        </div>

        {/* Dynamic stock status */}
        <div className="shrink-0">
          {isPreorder ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-[#C8102E] text-xs font-bold shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#C8102E] animate-pulse" />
              <span>{tProduct("availableForPreOrder")}</span>
            </span>
          ) : isOutOfStock ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>{tProduct("outOfStock")}</span>
            </span>
          ) : isLowStock ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>{tProduct("onlyLeftInStock", { count: currentStock })}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{tProduct("inStock")}</span>
            </span>
          )}
        </div>
      </div>

      {/* ── Variant selector ── */}
      {resolvedVariants.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase text-neutral-500 tracking-wider">
              {tProduct("selectModelVariant")}
            </p>
            {resolvedSelectedVariant && (
              <span className="text-xs text-neutral-500">
                {tProduct("selected")} <strong className="text-neutral-900">{resolvedSelectedVariant.displayName}</strong>
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {resolvedVariants.map((variant) => {
              const isSelected = resolvedSelectedVariant?.id === variant.id;
              const isVarOutOfStock = !isPreorder && (variant.stock ?? 0) <= 0;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => {
                    setSelectedVariant(variant);
                    setQuantity(1);
                  }}
                  className={`relative px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? isVarOutOfStock
                        ? "border-rose-400 bg-rose-50/80 text-rose-800 ring-2 ring-rose-300/40"
                        : "border-[#8A1538] bg-[#8A1538]/5 text-[#8A1538] ring-2 ring-[#8A1538]/20"
                      : isVarOutOfStock
                      ? "border-neutral-200 bg-neutral-100/90 text-neutral-400 hover:border-neutral-300"
                      : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50"
                  }`}
                >
                  <span className={isVarOutOfStock ? "line-through opacity-75" : ""}>
                    {variant.displayName}
                  </span>
                  {isPreorder ? null : isVarOutOfStock ? (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded">
                      {tProduct("outOfStock")}
                    </span>
                  ) : (
                    (variant.stock ?? 0) <= 5 && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                        {tProduct("leftCount", { count: variant.stock ?? 0 })}
                      </span>
                    )
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div ref={buyActionsRef} className="space-y-4 w-full">
      {isPreorder ? (
        /* ── Pre-Order Mode: Quantity + Prominent Red Pre-Order (WhatsApp) + WhatsApp Enquiry ── */
        <div className="space-y-3 w-full">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-neutral-500 tracking-wider">
              {tProduct("quantity")}
            </span>
            <span className="text-xs font-bold text-[#C8102E]">
              {tProduct("availableForPreOrder")}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full">
            {/* Stepper */}
            <div className="flex items-center justify-between sm:justify-start border border-neutral-200 rounded-xl bg-white overflow-hidden shadow-xs shrink-0 self-start sm:self-auto">
              <button
                type="button"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-3 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label={tProduct("decreaseQuantity")}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center font-bold text-sm text-neutral-900">
                {quantity}
              </span>
              <button
                type="button"
                disabled={quantity >= maxOrderQuantity}
                onClick={() => setQuantity((q) => Math.min(maxOrderQuantity, q + 1))}
                className="px-3 py-3 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label={tProduct("increaseQuantity")}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Action Buttons Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
              <a
                href={preorderWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3.5 px-5 rounded-xl bg-[#C8102E] hover:bg-[#a50d26] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all active:scale-[0.99]"
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span>{tProduct("preOrder")}</span>
              </a>

              <a
                href={preorderWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3.5 px-5 rounded-xl bg-[#25D366] hover:bg-[#1fb855] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all active:scale-[0.99]"
              >
                <WhatsAppIcon className="w-4 h-4 fill-white shrink-0" />
                <span>{tProduct("orderWhatsApp")}</span>
              </a>
            </div>
          </div>

          <p className="text-xs text-neutral-500 leading-relaxed">
            {tProduct("preOrderHelper")}
          </p>
        </div>
      ) : (
        <>
          {/* ── Quantity + Add to Cart — same row ── */}
          <div className="space-y-2 w-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-neutral-500 tracking-wider">{tProduct("quantity")}</span>
              {isOutOfStock ? (
                <span className="text-xs font-bold text-rose-600">{tProduct("currentlyUnavailable")}</span>
              ) : isLowStock ? (
                <span className="text-xs font-semibold text-amber-700">{tProduct("maxAvailable", { count: currentStock })}</span>
              ) : null}
            </div>
            <div className="flex items-center gap-2.5 sm:gap-3 w-full">
              {/* Stepper */}
              <div className={`flex items-center border border-neutral-200 rounded-xl bg-white overflow-hidden shadow-xs shrink-0 ${
                isOutOfStock ? "opacity-50 pointer-events-none" : ""
              }`}>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-2.5 sm:px-3 py-2.5 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label={tProduct("decreaseQuantity")}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 sm:w-10 text-center font-bold text-sm text-neutral-900">
                  {isOutOfStock ? 0 : quantity}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= currentStock}
                  onClick={() => setQuantity((q) => Math.min(currentStock, q + 1))}
                  className="px-2.5 sm:px-3 py-2.5 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label={tProduct("increaseQuantity")}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Add to Cart */}
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                className={`flex-1 sm:flex-initial py-3 px-4 sm:px-6 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-sm ${
                  isOutOfStock
                    ? "bg-neutral-200 text-neutral-400 cursor-not-allowed border border-neutral-300 shadow-none"
                    : addedToast
                    ? "bg-emerald-700 text-white cursor-pointer"
                    : "bg-[#8A1538] hover:bg-[#700f2c] text-white active:scale-[0.99] hover:shadow-md cursor-pointer"
                }`}
              >
                {isOutOfStock ? (
                  <>
                    <AlertCircle className="w-4 h-4 text-neutral-400" />
                    <span>{tProduct("outOfStock")}</span>
                  </>
                ) : addedToast ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-200" />
                    <span>{tProduct("addedToCart")}</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" />
                    <span>{tProduct("addToCart")}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ── COD + WhatsApp side by side ── */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleBuyWithCOD}
              className={`py-3.5 px-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center shadow-sm transition-all ${
                isOutOfStock
                  ? "bg-neutral-200 text-neutral-400 cursor-not-allowed border border-neutral-300 shadow-none"
                  : "bg-neutral-900 hover:bg-neutral-800 text-white hover:shadow-md active:scale-[0.99] cursor-pointer"
              }`}
            >
              <span>{isOutOfStock ? tProduct("outOfStock") : tProduct("cashOnDelivery")}</span>
            </button>

            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`py-3.5 px-3 rounded-2xl text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all active:scale-[0.99] ${
                isOutOfStock
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-[#25D366] hover:bg-[#1fb855]"
              }`}
            >
              <WhatsAppIcon className="w-4 h-4 fill-white shrink-0" />
              <span>{isOutOfStock ? tProduct("enquireOnWhatsApp") : tProduct("orderWhatsApp")}</span>
            </a>
          </div>
        </>
      )}
      </div>

      {/* ── Loyalty Points Earn Banner (Al Anees style) ── */}
      {(() => {
        const cfg = loyaltyProgram || DEFAULT_LOYALTY_SETTINGS;
        if (!cfg.enabled) return null;
        const earnedPts = calculateOrderPoints(currentPrice * Math.max(1, quantity), cfg.points_per_qar);
        if (earnedPts <= 0) return null;
        const programName =
          locale === "ar"
            ? cfg.program_name_ar || cfg.program_name || "نقاط ديلز"
            : cfg.program_name || "DealPoints";

        return (
          <div className="px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200/90 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <PointsCoinIcon className="w-5.5 h-5.5" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-neutral-900">
                  {tProduct("earnPointsLabel", {
                    program: programName,
                    points: earnedPts.toLocaleString(),
                  })}
                </p>
                <p className="text-[11px] text-neutral-500 leading-snug">
                  {tProduct("earnPointsHint", {
                    program: programName,
                    points: earnedPts.toLocaleString(),
                  })}
                </p>
              </div>
            </div>

            <Link
              href="/rewards"
              className="shrink-0 text-[11px] font-semibold text-[#8A1538] hover:underline"
            >
              {tProduct("viewRewardsLink")}
            </Link>
          </div>
        );
      })()}

      {/* ── Additional Info (Offers, Extended Warranty, Bundle Notes) ── */}
      {additionalInfoLines.length > 0 && (
        <div className="p-4 rounded-2xl bg-neutral-50/90 border border-neutral-200/75 space-y-2.5">
          <div className="flex items-center gap-2 text-neutral-800">
            <Info className="w-4 h-4 text-neutral-600 shrink-0" />
            <h3 className="text-xs sm:text-sm font-bold tracking-tight">
              {tProduct("additionalInfo")}
            </h3>
          </div>
          <div className="ps-6 space-y-2">
            {additionalInfoLines.map((line, idx) => (
              <p
                key={idx}
                className="text-xs sm:text-[13px] text-neutral-600 leading-relaxed"
              >
                {line}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* ── Free Gift card ── */}
      {isGiftEnabled && (
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-r rtl:bg-gradient-to-l from-amber-50 to-orange-50 border border-amber-200/80">
          {/* Gift image */}
          {giftImage ? (
            <div className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-white border border-amber-100 shadow-xs">
              <Image
                src={giftImage}
                alt={giftName || tProduct("freeGiftBadge")}
                fill
                sizes="64px"
                className="object-contain p-1"
              />
            </div>
          ) : (
            <div className="w-14 h-14 shrink-0 rounded-xl bg-amber-100 flex items-center justify-center">
              <Gift className="w-7 h-7 text-amber-600" />
            </div>
          )}
          {/* Gift info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Gift className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-700">
                {tProduct("freeGift")}
              </span>
            </div>
            {giftName && (
              <p className="text-sm font-bold text-neutral-900 truncate">{giftName}</p>
            )}
            <p className="text-xs text-emerald-700 font-semibold mt-0.5">
              {tProduct("complimentaryWithProduct")}
            </p>
          </div>
        </div>
      )}

      {/* ── Payment Options & Guarantee Badges ── */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-neutral-200/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-neutral-700">{tProduct("paymentOptions")}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-lg bg-[#8A1538] text-white text-[10px] font-black uppercase tracking-wide">
              {tProduct("cashOnDelivery")}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#25D366] text-white text-[10px] font-black uppercase tracking-wide">
              {tProduct("orderWhatsApp")}
            </span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
          <div className="inline-flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="font-semibold text-neutral-800">{tProduct("sevenDayReplacement")}</span>
          </div>
          <Link
            href="/return-policy"
            className="text-[11px] font-bold text-[#8A1538] hover:underline"
          >
            {tProduct("viewReturnPolicy")}
          </Link>
        </div>
      </div>

      {/* ── Trust bar ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-neutral-600">
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200/60">
          <Truck className="w-4 h-4 text-[#8A1538] shrink-0" />
          <span><strong>{tProduct("fastDeliveryLabel")}</strong><br className="hidden sm:block" /> {tProduct("fastDelivery24_48")}</span>
        </div>
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200/60">
          <ShieldCheck className="w-4 h-4 text-[#8A1538] shrink-0" />
          <span><strong>{tProduct("warranty")}</strong><br className="hidden sm:block" /> {resolvedProduct.displayWarranty || tProduct("oneYearOfficial")}</span>
        </div>
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200/60">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span><strong>{tProduct("genuine100")}</strong><br className="hidden sm:block" /> {tProduct("sealedOriginal")}</span>
        </div>
      </div>

      {/* ── Sticky Mobile Bottom Buy Bar (appears only after scrolling past main buy CTA) ── */}
      {showMobileStickyBar && (
        <div className="md:hidden fixed bottom-[56px] inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-neutral-200/90 shadow-[0_-6px_20px_rgba(0,0,0,0.08)] px-3 py-2.5 animate-in slide-in-from-bottom duration-200">
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-neutral-500 truncate max-w-[130px]">
                {resolvedProduct.displayName}
              </p>
              <p className="text-sm font-black text-[#8A1538] leading-tight">
                {formatPrice(currentPrice, locale, currency)}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isPreorder ? (
                <a
                  href={preorderWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-[#C8102E] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{tProduct("preOrder")}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm ${
                    isOutOfStock
                      ? "bg-neutral-200 text-neutral-400"
                      : "bg-[#8A1538] text-white active:scale-95"
                  }`}
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>{isOutOfStock ? tProduct("outOfStock") : tProduct("addToCart")}</span>
                </button>
              )}

              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={tProduct("orderWhatsApp")}
                className="p-2.5 rounded-xl bg-[#25D366] text-white shadow-sm active:scale-95"
              >
                <WhatsAppIcon className="w-4 h-4 fill-white" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

