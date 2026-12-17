import SiteHeader from "../components/SiteHeader";
import { festivalCopy } from "../lib/i18n";
import { requestLanguage } from "../lib/requestLanguage";
import "./home.css";

// 목록 페이지(홈, 도시별, 월별, 필터 목록)를 불러오는 동안 카드 모양 자리를 먼저 보여준다.
export default async function Loading() {
  const lang = await requestLanguage();
  return <>
    <SiteHeader lang={lang} />
    <main className="w skeleton" role="status" aria-busy="true">
      <span className="sr-only">{festivalCopy[lang].loading}</span>
      <div className="skeleton-title" aria-hidden="true" />
      <div className="rows" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => <div key={index} className="r skeleton-row">
          <div className="dt"><i /></div>
          <div className="nm"><i /><i /></div>
          <div className="badge"><i /></div>
        </div>)}
      </div>
    </main>
  </>;
}
