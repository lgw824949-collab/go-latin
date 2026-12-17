import Admin from "./Admin";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";

export const metadata = { title: "관리자 | GO LATIN Festivals", robots: { index: false } };

export default function AdminPage() {
  return (
    <>
    <SiteHeader lang="ko" />
    <main lang="ko" className="min-h-screen bg-paper px-4 py-12 text-ink [overflow-wrap:anywhere]">
      <Admin />
    </main>
    <SiteFooter lang="ko" contactEmail={process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim()} />
    </>
  );
}
