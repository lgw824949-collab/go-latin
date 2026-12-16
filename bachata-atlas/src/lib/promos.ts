import "server-only";

type Promo = {
  event_id: string;
  promo_code: string | null;
  promo_discount_text: string | null;
  promo_url: string;
};

async function readPublic<T>(view: "event_promos_public" | "events_public", fields: string, id?: string): Promise<T[]> {
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!origin || !key) return [];
  const url = new URL("/rest/v1/" + view, origin);
  url.searchParams.set("select", fields);
  if (id) url.searchParams.set(view === "events_public" ? "id" : "event_id", "eq." + id);
  const headers = new Headers({ apikey: key });
  if (key.startsWith("eyJ")) headers.set("Authorization", "Bearer " + key);
  try {
    const response = await fetch(url, {
      headers, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return [];
    const rows = await response.json();
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

export async function getPromos(id?: string) {
  const rows = await readPublic<Promo>("event_promos_public", "event_id,promo_code,promo_discount_text,promo_url", id);
  const promos = new Map<string, Promo>();
  for (const row of rows) {
    if (!row.promo_url?.startsWith("https://") || !URL.canParse(row.promo_url)) continue;
    const url = new URL(row.promo_url);
    if (!url.username && !url.password) promos.set(row.event_id, row);
  }
  return promos;
}

// The click endpoint receives a UUID, but the detail route uses the public slug.
export async function promoFallback(id: string) {
  const [row] = await readPublic<{ slug: string }>("events_public", "slug", id);
  return new Response(null, { status: 302, headers: {
    Location: "/festivals/" + encodeURIComponent(row?.slug || id),
    "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
  } });
}
