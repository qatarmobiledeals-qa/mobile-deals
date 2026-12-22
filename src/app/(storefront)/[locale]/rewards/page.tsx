import React from "react";
import { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { getCategories, getRewardProducts, getSiteSettings } from "@/lib/data";
import { DEFAULT_LOYALTY_SETTINGS } from "@/lib/loyalty";
import { AnnouncementBar } from "@/components/store/announcement-bar";
import { MainNavbar } from "@/components/store/main-navbar";
import { CategoryNav } from "@/components/store/category-nav";
import { Footer } from "@/components/store/footer";
import { MobileBottomNav } from "@/components/store/mobile-bottom-nav";
import { RewardsStoreClient } from "@/components/store/rewards-store-client";

export const revalidate = 86400; // 24 hours (on-demand revalidated on admin updates)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const settings = await getSiteSettings();
  const loyalty = settings.loyalty_program || DEFAULT_LOYALTY_SETTINGS;
  const programName =
    locale === "ar"
      ? loyalty.program_name_ar || loyalty.program_name
      : loyalty.program_name;

  return {
    title:
      locale === "ar"
        ? `متجر المكافآت - ${programName} | موبايل ديلز قطر`
        : `${programName} Rewards Store | Mobile Deals Qatar`,
    description:
      locale === "ar"
        ? "استبدل نقاطك المكتسبة بإكسسوارات وهدايا مجانية في قطر."
        : "Redeem your loyalty points for free genuine accessories and gifts in Qatar.",
  };
}

export default async function RewardsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [settings, categories, rewards] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getRewardProducts(),
  ]);

  const loyaltySettings = settings.loyalty_program || DEFAULT_LOYALTY_SETTINGS;

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-900">
      <AnnouncementBar
        items={settings.announcement_bar?.items}
        itemsAr={settings.announcement_bar?.items_ar}
      />
      <MainNavbar
        whatsappNumber={settings.whatsapp_number}
        currency={settings.currency}
      />
      <CategoryNav categories={categories} />

      <main className="flex-1 max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 w-full">
        <RewardsStoreClient
          rewards={rewards}
          loyaltySettings={loyaltySettings}
          whatsappNumber={settings.whatsapp_number}
        />
      </main>

      <Footer
        whatsappNumber={settings.whatsapp_number}
        storeEmail={settings.store_email}
        categories={categories}
      />
      <MobileBottomNav whatsappNumber={settings.whatsapp_number} />
    </div>
  );
}
