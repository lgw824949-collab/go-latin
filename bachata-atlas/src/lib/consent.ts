const consentedSlugs = new Set([
  "seoul-international-dance-festival-2027",
  "boracay-dance-escape-2027",
  "latin-notion-dance-festival-thailand-2027",
  "thailand-latin-extravaganza-2027",
]);

export function hasConsent(slug: string): boolean {
  return consentedSlugs.has(slug);
}
