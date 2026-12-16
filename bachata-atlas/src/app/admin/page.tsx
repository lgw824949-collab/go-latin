import Admin from "./Admin";

export const metadata = { title: "관리자 | GO LATIN Festivals", robots: { index: false } };

export default function AdminPage() {
  return (
    <main lang="ko" className="min-h-screen bg-paper px-4 py-12 text-ink [overflow-wrap:anywhere]">
      <Admin />
    </main>
  );
}
