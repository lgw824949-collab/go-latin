import { handler } from "./index.ts";

Deno.test("webhook authentication, links, locale, suppression and failure", async () => {
  const check = (ok: boolean) => { if (!ok) throw Error("check failed"); };
  const id = crypto.randomUUID();
  const secret = crypto.randomUUID();
  const mail = { recipient: "test-c10b@example.com", locale: "ko",
    confirmation: "c10b01" + crypto.randomUUID(), cancellation: "c10b02" + crypto.randomUUID() };
  let pending = true, calls = 0, sends = 0, status = 200;
  const handle = handler(name => name === "SITE_URL" ? undefined : secret,
    async (_, value) => {
      calls++;
      check(value === id);
      return pending ? mail : undefined;
    }, async (url, init) => {
      sends++;
      check(url === "https://api.resend.com/emails");
      const body = JSON.parse(String(init?.body));
      check(body.to[0] === mail.recipient && body.to.length === 1);
      check(body.subject.includes(mail.locale === "ko" ? "구독 확인" : "Confirm"));
      for (const [path, token] of [["subscribe/confirm", mail.confirmation], ["unsubscribe", mail.cancellation]]) {
        const link = "https://golatin.gowhere.com/" + path + "#e=test-c10b%40example.com&t=" + token;
        check(body.text.includes(link) && body.html.includes(link.replace("&", "&amp;")));
        if (path === "unsubscribe") check(body.headers["List-Unsubscribe"] === "<" + link + ">");
      }
      check(!JSON.stringify(body).includes("?"));
      return new Response(null, { status });
    });
  const request = async (value = secret) => (await handle(new Request("https://localhost", {
    method: "POST", headers: { "x-webhook-secret": value },
    body: JSON.stringify({ record: { id, email: "ignored", locale: "ignored" } }),
  }))).status;
  check(await request(crypto.randomUUID()) === 401 && calls === 0);
  check(await request() === 200 && sends === 1);
  pending = false;
  check(await request() === 200 && sends === 1);
  pending = true;
  mail.locale = "en";
  check(await request() === 200 && sends === 2);
  status = 503;
  check(await request() === 500 && sends === 3);
});
