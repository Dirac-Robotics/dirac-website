import type { MetadataRoute } from "next";
import { SITE } from "@/lib/config/site";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/preview", "/research", "/vision"] }, sitemap: `${SITE.url}/sitemap.xml` };
}
