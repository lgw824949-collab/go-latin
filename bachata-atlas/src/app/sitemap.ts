import type { MetadataRoute } from "next";
import { getEvents } from "../lib/events";
import { festivalUrl, siteOrigin } from "../lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await getEvents({ includeEnded: true });
  return [
    { url: siteOrigin + "/" },
    { url: siteOrigin + "/privacy" },
    ...events.map(event => ({
      url: festivalUrl(event.slug),
      lastModified: event.updated_at,
    })),
  ];
}
