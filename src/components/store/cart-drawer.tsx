"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCart } from "@/hooks/use-cart";
import { resolveTextField } from "@/lib/i18n/content-resolver";
import { formatPrice } from "@/lib/formatters";
import { generateCartWhatsAppUrl } from "@/lib/whatsapp";
import {
  X,
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  Truck,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

export function CartDrawer() {
  const locale = useLocale();
  const tCart = useTranslations("cart");
  const tProduct = useTranslations("product");
  const {
    items,
    totalItems,
    subtotal,
    deliveryFee,
    total,
    currency,
    whatsappNumber,
    updateQuantity,
    removeItem,
    isDrawerOpen,
    closeDrawer,
  } = useCart();

  // Close on Escape and lock background scroll while open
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

  if (!isDrawerOpen) return null;

  const whatsAppUrl = generateCartWhatsAppUrl({
    storeNumber: whatsappNumber || "+97455000000",
    items,
    total,
    currency: currency || "QAR",
    locale,
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={tCart("quickCartTitle")}>
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-200"
      />

      {/* Slide-Over Drawer Panel */}
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right rtl:slide-in-from-left duration-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-200/80 flex items-center justify-between bg-neutral-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#8A1538]/10 text-[#8A1538] flex items-center justify-center">
              <ShoppingBag className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-neutral-900 leading-tight">
                {tCart("quickCartTitle")}
              </h2>
              <p className="text-[11px] text-neutral-500 font-medium">
                {tCart("itemsInCart", { count: totalItems })}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label={tCart("closeCart")}
            className="p-2 rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-16 h-16 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-300 mb-3">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-neutral-800">{tCart("emptyTitle")}</h3>
              <p className="text-xs text-neutral-500 mt-1 max-w-xs">{tCart("emptySubtitle")}</p>
              <button
                type="button"
                onClick={closeDrawer}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#8A1538] hover:bg-[#6e102c] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {tCart("continueBrowsing")}
              </button>
            </div>
          ) : (
            items.map((item) => {
              const displayName = resolveTextField(
                item.productName,
                item.productNameAr,
                locale
              ).value;
              const displayVariant = resolveTextField(
                item.variantName,
                item.variantNameAr,
                locale,
                { optional: true }
              ).resolvedValue;

              return (
                <div
                  key={`${item.productId}-${item.variantId || "default"}`}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-neutral-50/70 border border-neutral-200/70"
                >
                  <Link
                    href={`/products/${item.productSlug}`}
                    onClick={closeDrawer}
                    className="relative w-18 h-18 rounded-xl bg-white border border-neutral-200/80 shrink-0 overflow-hidden flex items-center justify-center"
                  >
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={displayName}
                        fill
                        sizes="72px"
                        className="object-contain p-1.5"
                      />
                    ) : (
                      <span className="text-xl">📱</span>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.productSlug}`}
                        onClick={closeDrawer}
                        className="text-xs sm:text-[13px] font-bold text-neutral-900 hover:text-[#8A1538] line-clamp-2 leading-snug transition-colors"
                      >
                        {displayName}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId, item.variantId)}
                        aria-label={tCart("removeItem")}
                        className="p-1 text-neutral-400 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {displayVariant && (
                      <p className="text-[11px] text-neutral-500 mt-0.5 truncate">
                        {displayVariant}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      {/* Quantity Stepper */}
                      <div className="inline-flex items-center border border-neutral-200 rounded-lg bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.quantity - 1, item.variantId)
                          }
                          aria-label={tProduct("decreaseQuantity")}
                          className="px-2 py-1 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-neutral-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.quantity + 1, item.variantId)
                          }
                          aria-label={tProduct("increaseQuantity")}
                          className="px-2 py-1 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs sm:text-sm font-black text-[#8A1538]">
                        {formatPrice(item.price * item.quantity, locale, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals & Checkout CTAs */}
        {items.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-neutral-200/90 bg-white space-y-3 shadow-[0_-8px_24px_rgba(0,0,0,0.04)]">
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-neutral-600">
                <span>{tCart("subtotal")}</span>
                <span className="font-bold text-neutral-900">
                  {formatPrice(subtotal, locale, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between text-neutral-600">
                <span className="inline-flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-[#8A1538]" />
                  <span>{tCart("deliveryFee")}</span>
                </span>
                <span className="font-bold text-emerald-700">
                  {deliveryFee > 0 ? formatPrice(deliveryFee, locale, currency) : tCart("free")}
                </span>
              </div>
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-sm">
                <span className="font-extrabold text-neutral-900">{tCart("total")}</span>
                <span className="text-base font-black text-[#8A1538]">
                  {formatPrice(total, locale, currency)}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="w-full py-3 px-4 rounded-xl bg-[#8A1538] hover:bg-[#6e102c] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <span>{tCart("proceedToCheckout")}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1fb855] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 fill-white shrink-0" />
                  <span className="truncate">{tProduct("orderWhatsApp")}</span>
                </a>

                <Link
                  href="/cart"
                  onClick={closeDrawer}
                  className="py-2.5 px-3 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold flex items-center justify-center transition-colors"
                >
                  {tCart("viewFullCart")}
                </Link>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
