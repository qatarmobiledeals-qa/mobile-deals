"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useWishlist, WishlistItemSnapshot } from "@/hooks/use-wishlist";
import { useCart } from "@/hooks/use-cart";
import { resolveTextField } from "@/lib/i18n/content-resolver";
import { formatPrice } from "@/lib/formatters";
import { getOptimizedImageUrl } from "@/lib/cloudinary";
import { X, Heart, ShoppingCart, Trash2, Loader2 } from "lucide-react";

interface ApiProductRecord {
  id: string;
  name: string;
  name_ar?: string | null;
  slug: string;
  price: number;
  compare_at_price?: number | null;
  stock?: number;
  brand?: { name: string; name_ar?: string | null } | null;
  product_images?: Array<{ image_url: string; is_primary?: boolean }>;
}

export function WishlistDrawer() {
  const locale = useLocale();
  const tNav = useTranslations("nav");
  const tCart = useTranslations("cart");
  const {
    wishlist,
    savedItems,
    toggleWishlist,
    isDrawerOpen,
    closeDrawer,
    hydrateMissingSnapshots,
  } = useWishlist();
  const { addItem, currency } = useCart();
  const [loadingMissing, setLoadingMissing] = useState(false);

  // Close on Escape + lock body scroll
  useEffect(() => {
    if (!isDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  // Hydrate any legacy wishlist product IDs missing local snapshot metadata
  useEffect(() => {
    if (!isDrawerOpen || wishlist.length === 0) return;
    const missingIds = wishlist.filter((id) => !savedItems[id]);
    if (missingIds.length === 0) return;

    let cancelled = false;
    (async () => {
      try {
        await Promise.resolve();
        if (cancelled) return;
        setLoadingMissing(true);
        const res = await fetch(
          `/api/products/by-ids?ids=${encodeURIComponent(missingIds.join(","))}`
        );
        const data: { products?: ApiProductRecord[] } = res.ok
          ? await res.json()
          : { products: [] };
        if (cancelled) return;
        const snapshots: WishlistItemSnapshot[] = (data.products || []).map((p) => {
          const primaryImg =
            p.product_images?.find((img) => img.is_primary)?.image_url ||
            p.product_images?.[0]?.image_url ||
            "";
          return {
            id: p.id,
            name: p.name,
            name_ar: p.name_ar ?? null,
            slug: p.slug,
            price: Number(p.price),
            compare_at_price: p.compare_at_price ?? null,
            imageUrl: primaryImg ? getOptimizedImageUrl(primaryImg, "card") : "",
            brandName: p.brand?.name ?? null,
            brandNameAr: p.brand?.name_ar ?? null,
            stock: p.stock ?? 10,
          };
        });
        hydrateMissingSnapshots(snapshots);
      } catch {
        // Ignore transient hydration error
      } finally {
        if (!cancelled) setLoadingMissing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isDrawerOpen, wishlist, savedItems, hydrateMissingSnapshots]);

  if (!isDrawerOpen) return null;

  const displayList = wishlist
    .map((id) => savedItems[id])
    .filter((item): item is WishlistItemSnapshot => Boolean(item));

  const handleMoveToCart = (item: WishlistItemSnapshot) => {
    closeDrawer();
    addItem({
      productId: item.id,
      productName: item.name,
      productNameAr: item.name_ar ?? null,
      productSlug: item.slug,
      price: item.price,
      imageUrl: item.imageUrl,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={tNav("savedItems")}
    >
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-200"
      />

      {/* Slide-Over Panel */}
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right rtl:slide-in-from-left duration-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-200/80 flex items-center justify-between bg-neutral-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#8A1538] flex items-center justify-center">
              <Heart className="w-4.5 h-4.5 fill-[#8A1538]" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-neutral-900 leading-tight">
                {tNav("savedItems")}
              </h2>
              <p className="text-[11px] text-neutral-500 font-medium">
                {tCart("itemsInCart", { count: wishlist.length })}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label={tCart("closeWishlist")}
            className="p-2 rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {loadingMissing && displayList.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-12">
              <Loader2 className="w-7 h-7 animate-spin text-[#8A1538]" />
            </div>
          ) : displayList.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 flex items-center justify-center text-[#8A1538]/40 mb-3">
                <Heart className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-neutral-800">
                {tCart("emptyWishlistTitle")}
              </h3>
              <p className="text-xs text-neutral-500 mt-1 max-w-xs">
                {tCart("emptyWishlistSubtitle")}
              </p>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#8A1538] hover:bg-[#6e102c] text-white text-xs font-bold transition-colors"
              >
                {tCart("browseProducts")}
              </Link>
            </div>
          ) : (
            displayList.map((item) => {
              const displayName = resolveTextField(item.name, item.name_ar, locale).value;
              const displayBrand = resolveTextField(
                item.brandName,
                item.brandNameAr,
                locale,
                { optional: true }
              ).resolvedValue;

              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-neutral-50/70 border border-neutral-200/70"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeDrawer}
                    className="relative w-18 h-18 rounded-xl bg-[#F4F5F7] border border-neutral-200/70 shrink-0 overflow-hidden flex items-center justify-center"
                  >
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={displayName}
                        fill
                        sizes="72px"
                        className="object-contain p-1.5 mix-blend-multiply"
                      />
                    ) : (
                      <span className="text-xl">📱</span>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {displayBrand && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block truncate">
                            {displayBrand}
                          </span>
                        )}
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={closeDrawer}
                          className="text-xs sm:text-[13px] font-bold text-neutral-900 hover:text-[#8A1538] line-clamp-2 leading-snug transition-colors"
                        >
                          {displayName}
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(item.id)}
                        aria-label={tCart("removeSaved")}
                        className="p-1 text-neutral-400 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-black text-[#8A1538]">
                        {formatPrice(item.price, locale, currency)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleMoveToCart(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8A1538] hover:bg-[#6e102c] text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <ShoppingCart className="w-3 h-3" />
                        <span>{tCart("moveToCart")}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
