import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-festival-lang", request.nextUrl.searchParams.get("lang") === "ko" ? "ko" : "en");
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/", "/festivals/:id", "/cities/:slug", "/months/:ym", "/privacy", "/advertise", "/subscribe/confirm", "/unsubscribe"] };
