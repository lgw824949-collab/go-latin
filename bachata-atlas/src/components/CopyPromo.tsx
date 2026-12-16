"use client";

import { useEffect, useState } from "react";
import { festivalCopy } from "../lib/i18n";

export default function CopyPromo({ code, en }: { code: string; en: boolean }) {
  const copy = festivalCopy[en ? "en" : "ko"];
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      setState("error");
    }
  }

  return <div className="flex flex-wrap items-center gap-3">
    <code className="min-w-0 select-all whitespace-pre-wrap text-lg font-bold">{code}</code>
    <button type="button" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold"
      onClick={copyCode} aria-live="polite">{state === "copied" ? copy.copied : copy.copyCode}</button>
    {state === "error" && <span role="status" className="text-sm">{copy.copyError}</span>}
  </div>;
}
