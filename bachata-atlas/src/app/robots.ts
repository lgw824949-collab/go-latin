import type { MetadataRoute } from "next";
import { siteOrigin } from "../lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/go/", "/unsubscribe", "/subscribe/", "/admin"],
    },
    sitemap: siteOrigin + "/sitemap.xml",
  };
}
