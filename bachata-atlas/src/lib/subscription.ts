import "server-only";
import { koreanEnabled, mailCopy } from "./i18n";

type Action = "subscribe_request" | "subscribe_confirm" | "unsubscribe";

function normalizeEmail(value: unknown) {
  if (typeof value !== "string") return "";
  const email = value.trim().toLowerCase();
  if (email.length > 254) return "";
  const [local, domain, ...rest] = email.split("@");
  if (!local || local.length > 64 || !domain?.includes(".") || rest.length) return "";
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) || local.startsWith(".")
      || local.endsWith(".") || local.includes("..")) return "";
  return domain.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ? email : "";
}

export async function subscription(request: Request, action: Action) {
  const input = await request.json().catch(() => null);
  const signup = action === "subscribe_request";
  const lang = koreanEnabled && input?.lang === "ko" ? "ko" : "en";
  const message = signup ? mailCopy[lang].accepted : mailCopy[koreanEnabled ? "ko" : "en"].processed;
  const reply = () => Response.json({ message });
  if (signup && input?.website) return reply();
  const email = normalizeEmail(input?.email);
  if (!email) return signup ? Response.json({ message: mailCopy[lang].invalid }, { status: 400 }) : reply();
  if (!signup && (typeof input.token !== "string" || input.token.length !== 72)) return reply();

  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  try {
    if (key && origin) {
      const headers = new Headers({ apikey: key, "Content-Type": "application/json" });
      if (key.startsWith("eyJ")) headers.set("Authorization", "Bearer " + key);
      const response = await fetch(new URL("/rest/v1/rpc/" + action, origin), {
        method: "POST", headers, cache: "no-store", redirect: "error",
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify(signup ? { p_email: email, p_lang: lang } : { p_email: email, p_token: input.token }),
      });
      if (response.ok) return reply();
    }
  } catch {
    // Never log request data or upstream errors.
  }
  return signup ? Response.json({ message: mailCopy[lang].error }, { status: 503 }) : reply();
}
