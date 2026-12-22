import { MetadataRoute } from "next";

export const revalidate = 86400;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/account",
          "/en/account",
          "/ar/account",
          "/checkout",
          "/order-success/",
          "/api/",
          "/cart",
          "/search",
        ],
      },
    ],
    sitemap: "https://mobiledealsqa.com/sitemap.xml",
  };
}
