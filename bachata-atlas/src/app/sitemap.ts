import type { MetadataRoute } from "next";
import { getEvents } from "../lib/events";
import { festivalUrl, siteOrigin } from "../lib/site";
import { getListings } from "../lib/listings";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await getEvents({ includeEnded: true });
  return [
    { url: siteOrigin + "/" },
    { url: siteOrigin + "/privacy" },
    { url: siteOrigin + "/advertise" },
    ...events.map(event => ({
      url: festivalUrl(event.slug),
      lastModified: event.updated_at,
    })),
    ...getListings(events).map(({ path }) => ({ url: siteOrigin + path })),
  ];
}
