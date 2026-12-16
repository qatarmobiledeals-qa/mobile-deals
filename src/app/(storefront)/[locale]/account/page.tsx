import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getCategories, getSiteSettings } from "@/lib/data";
import { getCustomerPortalDataAction } from "@/app/actions/loyalty";
import { DEFAULT_LOYALTY_SETTINGS } from "@/lib/loyalty";
import { AnnouncementBar } from "@/components/store/announcement-bar";
import { MainNavbar } from "@/components/store/main-navbar";
import { CategoryNav } from "@/components/store/category-nav";
import { Footer } from "@/components/store/footer";
import { MobileBottomNav } from "@/components/store/mobile-bottom-nav";
import { CustomerAccountClient } from "@/components/store/customer-account-client";

export const dynamic = "force-dynamic";

export default async function CustomerAccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [settings, categories, portalData] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getCustomerPortalDataAction(),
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

      <main className="flex-1 max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 w-full">
        <CustomerAccountClient
          initialAuthenticated={portalData.authenticated}
          initialCustomer={portalData.customer}
          initialOrders={portalData.orders}
          initialTransactions={portalData.transactions}
          initialRedemptions={portalData.redemptions}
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
