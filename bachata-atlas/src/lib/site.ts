export const siteOrigin = new URL(
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://golatin.gowhere.com"
).origin;

export function festivalUrl(slug: string) {
  return siteOrigin + "/festivals/" + encodeURIComponent(slug);
}
