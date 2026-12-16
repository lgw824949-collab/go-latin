"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Workspace from "./Workspace";
import styles from "./admin.module.css";

type Access = "login" | "checking" | "denied" | SupabaseClient | "error";

export default function Admin() {
  const client = useRef<SupabaseClient | null>(null);
  const [access, setAccess] = useState<Access>("login");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    const db = client.current ??= createClient(url, key, { auth: { detectSessionInUrl: false } });
    let revision = 0;
    let account: string | undefined;
    let timer: ReturnType<typeof setTimeout>;
    const { data } = db.auth.onAuthStateChange((_, session) => {
      const current = ++revision;
      clearTimeout(timer);
      if (!session) {
        account = undefined;
        setAccess("login");
        return;
      }
      if (account !== session.user.id) setAccess("checking");
      account = session.user.id;
      // Run outside the auth callback so the SDK can release its session lock.
      timer = setTimeout(async () => {
        try {
          const { data: allowed, error } = await db.rpc("is_admin");
          if (current !== revision) return;
          setAccess(error ? "error" : allowed === true ? db : "denied");
        } catch {
          if (current === revision) setAccess("error");
        }
      }, 0);
    });
    return () => {
      revision++;
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = form.querySelector<HTMLInputElement>("#account")!;
    const password = form.querySelector<HTMLInputElement>("#password")!;
    setBusy(true);
    setFailed(false);
    try {
      const result = await client.current?.auth.signInWithPassword({
        email: email.value.trim(), password: password.value,
      });
      if (!result || result.error) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      form.reset();
      setBusy(false);
    }
  }

  async function logout() {
    setFailed(false);
    try {
      const result = await client.current?.auth.signOut({ scope: "local" });
      if (result?.error) setFailed(true);
    } catch {
      setFailed(true);
    }
  }

  if (access === "denied") return <p className="text-center">권한이 없습니다</p>;
  if (access === "checking") return <p role="status" className="text-center">권한 확인 중…</p>;
  if (access === "login") return (
    <form className={styles.login} method="post" autoComplete="off" onSubmit={login}>
      <span className={styles.brand}>GO LATIN Festivals</span>
      <h1>관리자 로그인</h1>
      <label>이메일<input id="account" type="email" autoComplete="off" required /></label>
      <label>비밀번호<input id="password" type="password" autoComplete="off" required /></label>
      <button disabled={busy}>{busy ? "확인 중…" : "로그인"}</button>
      {failed && <p role="alert">로그인할 수 없습니다. 다시 시도해 주세요.</p>}
    </form>
  );

  return <div className={styles.workspace}>
    <header className="flex flex-wrap items-center justify-between gap-4">
      <h1>GO LATIN Festivals</h1>
      <button onClick={logout}>로그아웃</button>
    </header>
    {failed && <p role="alert">로그아웃에 실패했습니다.</p>}
    {access !== "error" ? <Workspace db={access} /> : <p role="alert">권한 확인에 실패했습니다. 새로고침해 주세요.</p>}
  </div>;
}
