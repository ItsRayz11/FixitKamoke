import type { MetadataRoute } from "next";
import { site } from "@/config/site";

// Re-read hourly (SITE_URL at run time, not only when the site was built); crawlers fetch this often.
export const revalidate = 3600;

// Demo and staging builds must never be indexed.
export default function robots(): MetadataRoute.Robots {
  if (site.demoMode) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/cart", "/checkout", "/order/", "/track", "/account", "/repairs/status/", "/repairs/track", "/unsubscribe", "/maintenance", "/compare",
      // Filtered and searched shop listings are rendered per request; crawlers get the plain /shop and the category pages instead.
      "/shop?"] },
    sitemap: `${site.baseUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
