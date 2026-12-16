import postgres from "npm:postgres@3.4.7";
import { timingSafeEqual } from "node:crypto";

type Mail = { recipient: string; locale: string; confirmation: string; cancellation: string };

type Store = {
  issue(id: string): Promise<Mail | undefined>;
  markSent(id: string): Promise<void>;
  pendingIds(): Promise<string[]>;
  close?(): Promise<void>;
};

function connect(url: string): Store {
  const sql = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  return {
    async issue(id) {
      const [row] = await sql<Mail[]>`select * from festival_mail.issue(${id}::uuid)`;
      return row;
    },
    async markSent(id) {
      await sql`select festival_mail.mark_sent(${id}::uuid)`;
    },
    async pendingIds() {
      const rows = await sql<{ id: string }[]>`select id from festival_mail.pending_ids() limit 20`;
      return rows.map(row => row.id);
    },
    close: () => sql.end({ timeout: 2 }),
  };
}

type Settings = { site: URL; key: string; from: string };

async function deliver(id: string, store: Store, send: typeof fetch, { site, key, from }: Settings) {
  // The DB's two-minute issue lease prevents duplicate sends across webhooks and sweeps.
  const mail = await store.issue(id);
  if (!mail) return "skipped";

  const link = (path: string, token: string) =>
    site.origin + path + "#" + new URLSearchParams({ e: mail.recipient, t: token });
  const confirm = link("/subscribe/confirm", mail.confirmation);
  const cancel = link("/unsubscribe", mail.cancellation);
  const ko = mail.locale === "ko";
  const subject = ko ? "GO LATIN Festivals 구독 확인 및 해지" : "GO LATIN Festivals — Confirm or unsubscribe";
  const intro = ko ? "페스티벌 소식을 받으려면 24시간 안에 구독을 확인해 주세요." :
    "Confirm within 24 hours to receive festival news.";
  const yes = ko ? "구독 확인" : "Confirm subscription";
  const no = ko ? "구독 해지" : "Unsubscribe";
  const anchor = (url: string, label: string) =>
    '<a href="' + url.replaceAll("&", "&amp;") + '">' + label + '</a>';
  const response = await send("https://api.resend.com/emails", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [mail.recipient], subject,
      text: [intro, yes + ": " + confirm, no + ": " + cancel].join("\n\n"),
      html: "<p>" + intro + "</p><p>" + anchor(confirm, yes) + "</p><footer>" + anchor(cancel, no) + "</footer>",
      headers: { "List-Unsubscribe": "<" + cancel + ">" },
    }),
  });
  void response.body?.cancel().catch(() => {});
  if (response.status === 429) return "limited";
  if (!response.ok) return "failed";

  // Retry the receipt only. Never repeat the HTTP send in this call.
  for (const delay of [0, 100, 200, 400]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    try {
      await store.markSent(id);
      return "sent";
    } catch {
      // Never log DB errors or mail contents.
    }
  }
  return "failed";
}

type MockIssue = (url: string, id: string) => Promise<Mail | undefined>;

export function handler(env = (name: string) => Deno.env.get(name),
  adapter?: Store | MockIssue, send: typeof fetch = fetch) {
  return async (req: Request) => {
    let store: Store | undefined;
    const reply = (status: number) => new Response(null, { status });
    try {
      const encoder = new TextEncoder();
      const expected = encoder.encode(env("WEBHOOK_SECRET") ?? "");
      const actual = encoder.encode(req.headers.get("x-webhook-secret") ?? "");
      if (!expected.length || actual.length !== expected.length ||
          !timingSafeEqual(actual, expected)) return reply(401);
      if (req.method !== "POST") return reply(405);
      const body = await req.json().catch(() => null);
      const sweep = body?.sweep === true;
      const id = body?.record?.id;
      if (!sweep && (typeof id !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))) return reply(400);

      const db = env("SUPABASE_DB_URL");
      const key = env("RESEND_API_KEY")?.trim();
      const from = env("RESEND_FROM")?.trim();
      const site = new URL(env("SITE_URL")?.trim() || "https://golatin.gowhere.com");
      if (!db || !key || !from || site.protocol !== "https:") return reply(500);
      // Keep the original single-message test adapter isolated from Postgres.
      store = typeof adapter === "function" ? {
        issue: value => adapter(db, value),
        markSent: async () => {},
        pendingIds: async () => [],
      } : adapter ?? connect(db);

      const counts = { sent: 0, failed: 0, skipped: 0 };
      const ids = sweep ? (await store.pendingIds()).slice(0, 20) : [id];
      for (const value of ids) {
        const result = await deliver(value, store, send, { site, key, from })
          .catch(() => "failed" as const);
        if (result === "limited") {
          counts.failed++;
          break;
        }
        counts[result]++;
      }
      return sweep ? Response.json(counts) : reply(counts.failed ? 500 : 200);
    } catch {
      return reply(500);
    } finally {
      await store?.close?.().catch(() => {});
    }
  };
}

if (import.meta.main) Deno.serve(handler());
