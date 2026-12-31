import { NextResponse, type NextRequest } from "next/server";
import { koreanEnabled } from "./lib/i18n";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  const { pathname, searchParams } = request.nextUrl;
  const ko = (koreanEnabled || pathname === "/privacy") && searchParams.get("lang") === "ko";
  headers.set("x-festival-lang", ko ? "ko" : "en");
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/", "/festivals/:id", "/cities/:slug", "/months/:ym", "/privacy", "/advertise", "/subscribe/confirm", "/unsubscribe"] };
