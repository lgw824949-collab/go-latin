"use client";

import { useEffect, useRef, useState } from "react";
import { brand, festivalCopy, koreanEnabled, languages } from "../lib/i18n";
import "../app/home.css";

type Lang = "en" | "ko";
type Props = {
  lang: Lang;
  /** 홈에서는 같은 페이지 앵커, 다른 페이지에서는 홈의 앵커로 이동한다. */
  home?: boolean;
  /** 홈은 새로고침 없이 언어를 바꾼다. 없으면 ?lang= 링크를 쓴다. */
  onLanguage?: (lang: Lang) => void;
};

export default function SiteHeader({ lang, home = false, onLanguage }: Props) {
  const en = lang === "en";
  const other: Lang = en ? "ko" : "en";
  const copy = festivalCopy[lang];
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const base = home ? "" : "/?lang=" + lang;
  const links = [
    ["#events", copy.find],
    ["#world", copy.map],
    ["#continents", copy.regions],
    ["#host", copy.host],
  ] as const;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const label = <>
    <span aria-current={!en ? "true" : undefined}>{languages.ko}</span>
    {" / "}
    <span aria-current={en ? "true" : undefined}>{languages.en}</span>
  </>;
  const close = () => setOpen(false);

  return (
    <nav>
      <div className="w">
        <a className="logo" href={"/?lang=" + lang}>
          {brand.slice(0, brand.lastIndexOf(" "))} <i>{brand.slice(brand.lastIndexOf(" ") + 1)}</i>
        </a>
        <div className="service-links">
          <a href={"/?lang=" + lang} aria-current={home ? "page" : undefined}>{copy.festivals}</a>
        </div>
        {links.map(([hash, text]) => <a key={hash} href={base + hash}>{text}</a>)}
        <span className="sp" />
        {koreanEnabled && (
          <div className="languages" role="group" aria-label={copy.language}>
            {onLanguage
              ? <button type="button" onClick={() => onLanguage(other)}>{label}</button>
              : <a href={"?lang=" + other} hrefLang={other}>{label}</a>}
          </div>
        )}
        <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open}
          aria-controls="site-menu" onClick={() => setOpen(value => !value)}>
          {copy.menu}
        </button>
        <a className="btn p" href={base + "#host"}>{copy.list}</a>
      </div>
      <div id="site-menu" className="site-menu" hidden={!open}>
        <div className="w">
          {links.map(([hash, text]) => <a key={hash} href={base + hash} onClick={close}>{text}</a>)}
          <a className="btn p" href={base + "#host"} onClick={close}>{copy.list}</a>
        </div>
      </div>
    </nav>
  );
}
