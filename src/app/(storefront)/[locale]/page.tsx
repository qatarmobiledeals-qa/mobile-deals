import React from "react";
import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getBanners,
  getBrands,
  getCategories,
  getBestDeals,
  getBestSellers,
  getFeaturedProducts,
  getLatestProducts,
  getNewArrivals,
  getSiteSettings,
  getTodayDeals,
} from "@/lib/data";
import { AnnouncementBar } from "@/components/store/announcement-bar";
import { MainNavbar } from "@/components/store/main-navbar";
import { CategoryNav } from "@/components/store/category-nav";
import { HeroSection } from "@/components/store/hero-section";
import { BrandStrip } from "@/components/store/brand-strip";
import { CategoryGrid } from "@/components/store/category-grid";
import { HomepageSpotlight } from "@/components/store/homepage-spotlight";
import { TodaysDeals } from "@/components/store/todays-deals";
import { FeaturedSection } from "@/components/store/featured-section";
import { TrustBar } from "@/components/store/trust-bar";
import { Footer } from "@/components/store/footer";
import { MobileBottomNav } from "@/components/store/mobile-bottom-nav";

// Cached for 24 hours to prevent Vercel ISR write limit exhaustion during ad campaigns.
// Updates occur automatically on admin changes via on-demand revalidatePath.
export const revalidate = 86400; // 24 hours

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isArabic = locale === "ar";
  const baseUrl = "https://mobiledealsqa.com";
  const [tMeta, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: "metadata" }),
    getTranslations({ locale, namespace: "common" }),
  ]);

  return {
    title: {
      absolute: tMeta("siteTitle"),
    },
    description: tMeta("siteDescription"),
    alternates: {
      canonical: `${baseUrl}/${locale}`,
      languages: {
        en: `${baseUrl}/en`,
        ar: `${baseUrl}/ar`,
        "x-default": `${baseUrl}/en`,
      },
    },
    openGraph: {
      title: tMeta("homeTitle"),
      description: tMeta("homeDescription"),
      url: `${baseUrl}/${locale}`,
      locale: isArabic ? "ar_QA" : "en_QA",
      type: "website",
      images: [
        {
          url: "https://mobiledealsqa.com/fav-icon.png",
          alt: tCommon("storeNameQatar"),
          width: 512,
          height: 512,
        },
      ],
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const baseUrl = "https://mobiledealsqa.com";

  // Efficient parallel data fetching: single round-trip execution
  const [
    categories,
    brands,
    banners,
    bestDeals,
    bestSellers,
    todayDeals,
    featuredProducts,
    newArrivals,
    latestProducts,
    settings,
    tMeta,
    tCommon,
  ] = await Promise.all([
    getCategories(),
    getBrands(),
    getBanners(),
    getBestDeals(),
    getBestSellers(),
    getTodayDeals(),
    getFeaturedProducts(),
    getNewArrivals(),
    getLatestProducts(12),
    getSiteSettings(),
    getTranslations({ locale, namespace: "metadata" }),
    getTranslations({ locale, namespace: "common" }),
  ]);

  const localizedStoreName = tCommon("storeNameQatar");
  const localizedDescription = tMeta("siteDescription");

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: localizedStoreName,
    url: `${baseUrl}/${locale}`,
    logo: "https://mobiledealsqa.com/fav-icon.png",
    description: localizedDescription,
    telephone: settings.whatsapp_number || "+97455000000",
    email: settings.store_email || "support@mobiledealsqa.com",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Doha",
      addressCountry: "QA",
    },
    currenciesAccepted: "QAR",
    paymentAccepted: "Cash, Cash on Delivery",
    priceRange: "$$",
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: localizedStoreName,
    url: `${baseUrl}/${locale}`,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${baseUrl}/${locale}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <main className="min-h-screen flex flex-col bg-white">
      {/* Inject Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />

      {/* 1. Top Announcement Bar */}
      <AnnouncementBar
        items={settings.announcement_bar?.items}
        itemsAr={settings.announcement_bar?.items_ar}
        currency={settings.currency}
      />

      {/* 2. Main Sticky Navbar */}
      <MainNavbar
        whatsappNumber={settings.whatsapp_number}
        currency={settings.currency}
      />

      {/* 3. Horizontal Category Navigation */}
      <CategoryNav categories={categories} />

      {/* 4. Hero Section with Framed Banner & Slim Trust Bar */}
      <HeroSection
        banners={banners}
        whatsappNumber={settings.whatsapp_number}
      />

      {/* 5. Circular Brand Logos Strip (CMS-Managed via /admin/brands) */}
      <BrandStrip brands={brands} mode="link" />

      {/* 6. Shop by Category (Circular Bubbles + View More) */}
      <CategoryGrid categories={categories} />

      {/* 7. 3-Column Feature Showcase: New & Trending | Hero Picks | In Focus (CMS Toggleable) */}
      {(() => {
        const compactForCard = <T extends (typeof latestProducts)[number]>(list: T[]): T[] =>
          list.map((p) => {
            const specs = (p.specifications || {}) as Record<string, string>;
            const cardSpecs: Record<string, string> = {};
            if (specs.gift_enabled) cardSpecs.gift_enabled = specs.gift_enabled;
            if (specs.gift_image) cardSpecs.gift_image = specs.gift_image;
            if (specs.is_preorder) cardSpecs.is_preorder = specs.is_preorder;
            const primaryImgs = p.product_images?.length
              ? [p.product_images.find((i) => i.is_primary) || p.product_images[0]]
              : [];
            return {
              ...p,
              description: null,
              description_ar: null,
              specifications: cardSpecs,
              specifications_ar: null,
              translation_metadata: null,
              product_images: primaryImgs,
            };
          });

        const compactNewArrivals = compactForCard(newArrivals);
        const compactBestSellers = compactForCard(bestSellers);
        const compactBestDeals = compactForCard(bestDeals);
        const compactTodayDeals = compactForCard(todayDeals);
        const compactFeatured = compactForCard(featuredProducts);
        const compactLatest = compactForCard(latestProducts);

        return (
          <>
            <HomepageSpotlight
              newArrivals={compactNewArrivals}
              trendingProducts={compactBestSellers}
              heroDeals={compactBestDeals.length > 0 ? compactBestDeals : compactTodayDeals}
              inFocus={compactFeatured}
              fallbackProducts={compactLatest}
              currency={settings.currency}
              config={settings.homepage_spotlight}
            />

            {/* 8. Best Deals Section (Dynamic — only is_best_deal products, max 10) */}
            <TodaysDeals products={compactBestDeals} currency={settings.currency} />

            {/* 7. Featured Products Collection (if any active) */}
            <FeaturedSection
              products={compactFeatured}
              currency={settings.currency}
            />
          </>
        );
      })()}

      {/* 8. Black Bottom Trust Bar */}
      <TrustBar />

      {/* 9. Store Footer */}
      <Footer
        whatsappNumber={settings.whatsapp_number}
        storeEmail={settings.store_email}
        categories={categories}
      />

      {/* 10. Sticky Mobile Bottom Navigation */}
      <MobileBottomNav whatsappNumber={settings.whatsapp_number} />
    </main>
  );
}
