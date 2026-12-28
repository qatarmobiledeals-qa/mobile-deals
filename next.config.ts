import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "wqvoocwddvdwyexpgodq.supabase.co",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
  async redirects() {
    const puraMidnightBlack =
      "huawei-pura-x-max-5g-12gb-512gb-huawei-magnetic-case-with-standhuawei-earbuds-freeclip-2-black-midnight-black";
    const puraIceWhite =
      "huawei-pura-x-max-5g-12gb-512gb-huawei-magnetic-case-with-standhuawei-earbuds-freeclip-2-black-ice-white";
    const puraBordeauxRed =
      "huawei-pura-x-max-5g-12gb-512gb-huawei-magnetic-case-with-standhuawei-earbuds-freeclip-2-black-bordeaux-red";

    const legacyProductRedirects: Array<[string, string]> = [
      [
        "pre-order-huawei-pura-x-max-5g-smartphone-12-gb-ram-512-gb-storage",
        puraMidnightBlack,
      ],
      [
        "huawei-pura-x-max-5g-smartphone-12-gb-ram-512-gb-storage-purplish-blue",
        puraMidnightBlack,
      ],
      [
        "huawei-pura-x-max-5g-smartphone-12-gb-ram-512-gb-storage-ice-white-hope-l29c",
        puraIceWhite,
      ],
      [
        "huawei-pura-x-max-5g-smartphone-12-gb-ram-512-gb-storage-olive-gold-hope-l29c",
        puraBordeauxRed,
      ],
    ];

    return [
      {
        source: "/products",
        destination: "/shop",
        permanent: true,
      },
      ...legacyProductRedirects.flatMap(([oldSlug, newSlug]) => [
        {
          source: `/:locale(en|ar)/products/${oldSlug}`,
          destination: `/:locale/products/${newSlug}`,
          permanent: true,
        },
        {
          source: `/products/${oldSlug}`,
          destination: `/en/products/${newSlug}`,
          permanent: true,
        },
      ]),
    ];
  },
};

export default withNextIntl(nextConfig);
