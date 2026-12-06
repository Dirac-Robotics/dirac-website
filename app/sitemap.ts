import type { MetadataRoute } from "next";
import { SITE } from "@/lib/config/site";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/register", "/privacy"].map(path => ({ url: `${SITE.url}${path}`, changeFrequency: "monthly", priority: path === "/" ? 1 : 0.5 }));
}
