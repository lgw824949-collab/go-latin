import { diagnostics } from "../../../lib/i18n";
import { getPromos, promoFallback } from "../../../lib/promos";
import "server-only";

const bot = /bot|crawler|spider|slurp|facebookexternalhit|facebookcatalog|preview|headless|lighthouse|whatsapp|curl\/|wget\/|python-requests/i;
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function headers(key: string) {
  const result = new Headers({ apikey: key });
  if (key.startsWith("eyJ")) result.set("Authorization", "Bearer " + key);
  return result;
}

export async function GET(request: Request, context: RouteContext<"/go/[eventId]">) {
  const { eventId } = await context.params;
  const query = new URL(request.url).searchParams;
  const type = query.get("t");
  const missing = () => new Response(null, { status: 404 });
  if (!uuid.test(eventId) || (type !== "official" && type !== "social" && type !== "promo")) return missing();

  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!origin || !key) return type === "promo" ? promoFallback(eventId) : new Response(null, { status: 503 });
  let destination: URL;
  if (type === "promo") {
    const promo = (await getPromos(eventId)).get(eventId.toLowerCase());
    if (!promo) return promoFallback(eventId);
    destination = new URL(promo.promo_url);
  } else {
    const lookup = new URL("/rest/v1/events_public", origin);
    const field = type === "official" ? "official_url" : "social_url";
    lookup.searchParams.set("select", field);
    lookup.searchParams.set("id", "eq." + eventId);
    const response = await fetch(lookup, { headers: headers(key), cache: "no-store" });
    if (!response.ok) return new Response(null, { status: 502 });
    const value = (await response.json())[0]?.[field];
    if (typeof value !== "string" || !/^https?:\/\//i.test(value) || !URL.canParse(value)) return missing();
    destination = new URL(value);
    if (destination.username || destination.password) return missing();
  }

  const agent = request.headers.get("user-agent");
  if (request.method === "GET" && agent && !bot.test(agent) &&
      !request.headers.get("purpose")?.includes("prefetch") &&
      !request.headers.get("sec-purpose")?.includes("prefetch")) {
    const auth = headers(key);
    auth.set("Content-Type", "application/json");
    auth.set("Prefer", "return=minimal");
    try {
      const saved = await fetch(new URL("/rest/v1/rpc/log_event_click", origin), {
        method: "POST", headers: auth, redirect: "error", signal: AbortSignal.timeout(2000),
        body: JSON.stringify({ p_event_id: eventId, p_link_type: type, p_lang: query.get("lang") === "ko" ? "ko" : "en" }),
      });
      if (!saved.ok) console.warn(diagnostics.rpc, saved.status);
    } catch {
      console.warn(diagnostics.unavailable);
    }
  }
  return new Response(null, { status: 302, headers: {
    Location: destination.href, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
  } });
}
