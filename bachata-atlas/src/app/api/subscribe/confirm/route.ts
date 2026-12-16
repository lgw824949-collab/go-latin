import { subscription } from "../../../../lib/subscription";

export function POST(request: Request) {
  return subscription(request, "subscribe_confirm");
}
