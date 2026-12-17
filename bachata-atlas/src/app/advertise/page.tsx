import { advertiseCopy, brand, languages } from "../../lib/i18n";
import { requestLanguage } from "../../lib/requestLanguage";
import { siteOrigin } from "../../lib/site";

export async function generateMetadata() {
  const { title, description } = advertiseCopy[await requestLanguage()];
  const canonical = siteOrigin + "/advertise";
  return {
    title, description, alternates: { canonical },
    openGraph: { title, description, url: canonical, siteName: brand, type: "website" },
  };
}

export default async function AdvertisePage() {
  const lang = await requestLanguage();
  const copy = advertiseCopy[lang];
  const { NEXT_PUBLIC_CONTACT_EMAIL } = process.env;
  const contact = NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const subject = encodeURIComponent("GO LATIN listing: {your festival}");

  return <main className="mx-auto max-w-2xl px-5 py-10 [overflow-wrap:anywhere]">
    <header className="flex flex-wrap justify-between gap-3">
      <a className="inline-flex min-h-11 items-center font-black" href={"/?lang=" + lang}>{brand}</a>
      <a className="inline-flex min-h-11 items-center" href={lang === "en" ? "?lang=ko" : "?lang=en"}>{languages.ko} / {languages.en}</a>
    </header>
    <article className="mt-10 grid gap-5 rounded-3xl border border-line bg-white p-6 leading-relaxed sm:p-10">
      <h1 className="text-3xl">{copy.title}</h1>
      <p>{copy.description}</p>
      <h2 className="text-xl font-bold">{copy.benefits}</h2>
      <ul className="list-disc space-y-3 pl-5">
        {copy.items.map(item => <li key={item}>{item}</li>)}
      </ul>
      <h2 className="text-xl font-bold">{copy.model}</h2>
      <p>{copy.terms}</p>
      <p>{copy.rate}</p>
      <h2 className="text-xl font-bold">{copy.listing}</h2>
      {contact ? <>
        <p>{copy.instruction}</p>
        <a className="btn p justify-self-start" href={"mailto:" + contact + "?subject=" + subject}>{copy.button}</a>
      </> : <p>{copy.pending}</p>}
    </article>
  </main>;
}
