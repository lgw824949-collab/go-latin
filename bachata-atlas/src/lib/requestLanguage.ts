import { headers } from "next/headers";

export async function requestLanguage() {
  return (await headers()).get("x-festival-lang") === "ko" ? "ko" : "en";
}
