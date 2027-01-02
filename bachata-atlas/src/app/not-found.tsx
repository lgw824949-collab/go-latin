import { requestLanguage } from "../lib/requestLanguage";

export default async function NotFound() {
  const ko = (await requestLanguage()) === "ko";
  return (
    <main className="min-h-screen grid place-content-center gap-4 text-center">
      <h1>404</h1>
      <p>{ko ? "페이지를 찾을 수 없습니다." : "This page could not be found."}</p>
      <a className="underline" href={ko ? "/?lang=ko" : "/"}>{ko ? "홈으로 돌아가기" : "Back to home"}</a>
    </main>
  );
}
