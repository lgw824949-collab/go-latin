"use client";

import { useEffect, useState, type FormEvent } from "react";
import { brand, koreanEnabled, languages, mailCopy } from "../lib/i18n";

type Lang = keyof typeof mailCopy;
type State = "accepted" | "error" | "busy" | "invalid" | "missing" | "processed";

function send(url: string, data: Record<string, string>) {
  return fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data), cache: "no-store", redirect: "error", referrerPolicy: "no-referrer",
  });
}

export function SubscribeForm({ lang }: { lang: Lang }) {
  const copy = mailCopy[lang];
  const [state, setState] = useState<State>();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "busy") return;
    const form = e.currentTarget;
    const fields = new FormData(form);
    setState("busy");
    try {
      const res = await send("/api/subscribe", {
        email: String(fields.get("email")), lang, website: String(fields.get("website") ?? ""),
      });
      if (res.ok) form.reset();
      setState(res.ok ? "accepted" : res.status === 400 ? "invalid" : "error");
    } catch { setState("error"); }
  }

  return <section className="w py-10" id="subscribe">
    <h2 className="text-2xl">{copy.title}</h2>
    <p className="py-2 text-sm">{copy.hint} <a className="underline" href={"/privacy?lang=" + lang}>{copy.privacy}</a></p>
    <form method="post" onSubmit={submit} className="flex max-w-xl flex-col gap-3 sm:flex-row">
      <input hidden tabIndex={-1} autoComplete="off" name="website" />
      <input required type="email" name="email" maxLength={254} autoComplete="email"
        placeholder={copy.email} aria-label={copy.email} className="min-w-0 flex-1 rounded-full border border-line bg-white px-5 py-3" />
      <button className="btn p" disabled={state === "busy"}>{copy.submit}</button>
    </form>
    <p role="status" className="pt-2">{state && copy[state]}</p>
  </section>;
}

export function MailPage({ lang, page, contact }: {
  lang: Lang; page: "privacy" | "confirm" | "unsubscribe"; contact?: string;
}) {
  const copy = mailCopy[lang];
  const [state, setState] = useState<State>("missing");
  useEffect(() => {
    if (page === "privacy" || !location.hash) return;
    const params = new URLSearchParams(location.hash.slice(1));
    history.replaceState(history.state, "", location.pathname + location.search);
    const email = params.get("e")?.replaceAll(" ", "+");
    const token = params.get("t");
    if (!email || !token) return;
    const url = page === "confirm" ? "/api/subscribe/confirm" : "/api/unsubscribe";
    void send(url, { email, token }).then(res => setState(res.ok ? "processed" : "error"))
      .catch(() => setState("error"));
  }, [page]);

  return <main className="info-page mx-auto max-w-2xl px-5 py-10 [overflow-wrap:anywhere]">
    <header className="flex flex-wrap justify-between gap-3">
      <a className="font-black" href={"/?lang=" + (koreanEnabled ? lang : "en")}>{brand}</a>
      {(page === "privacy" || koreanEnabled) && (
        <a href={lang === "en" ? "?lang=ko" : "?lang=en"}>{languages.ko} / {languages.en}</a>
      )}
    </header>
    <article className="mt-10 grid gap-5 rounded-3xl border border-line bg-white p-6 sm:p-10">
      <h1 className="text-3xl">{copy[page]}</h1>
      {page === "privacy" ? <>
        <p>{copy.policy}</p>
        {contact && <p>{copy.contact} <a className="underline" href={"mailto:" + contact}>{contact}</a></p>}
      </> : <p role="status">{copy[state]}</p>}
    </article>
  </main>;
}
