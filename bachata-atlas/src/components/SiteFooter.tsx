import { brand, contactLink, festivalCopy } from "../lib/i18n";
import "../app/home.css";

type Props = { lang: "en" | "ko"; contactEmail?: string };

export default function SiteFooter({ lang, contactEmail }: Props) {
  const copy = festivalCopy[lang];
  return (
    <footer><div className="w">
      <div>{brand}</div>
      <a href={"/advertise?lang=" + lang}>{copy.advertise}</a>
      {contactEmail && <a href={contactLink(contactEmail)}>{copy.add}</a>}
      <div>{copy.footer}</div>
    </div></footer>
  );
}
