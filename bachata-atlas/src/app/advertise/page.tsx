import { advertiseCopy, brand } from "../../lib/i18n";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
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

  return <>
    <SiteHeader lang={lang} />
    <main className="info-page mx-auto max-w-2xl px-5 py-10 [overflow-wrap:anywhere]">
    <article className="grid gap-5 rounded-3xl border border-line bg-white p-6 leading-relaxed sm:p-10">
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
      <a
        className="btn p min-h-[44px] justify-self-start"
        href="https://www.instagram.com/golatin.festivals/"
        target="_blank"
        rel="noopener noreferrer"
      >{copy.button}</a>
    </article>
  </main>
    <SiteFooter lang={lang} />
  </>;
}
