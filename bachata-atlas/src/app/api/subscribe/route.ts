import { subscription } from "../../../lib/subscription";

export function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_SUBSCRIBE_ENABLED !== "true") {
    return new Response(null, { status: 503 });
  }
  return subscription(request, "subscribe_request");
}
