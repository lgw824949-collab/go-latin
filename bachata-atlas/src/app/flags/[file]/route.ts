import * as flags from "country-flag-icons/string/3x2";

export async function GET(_request: Request, context: RouteContext<"/flags/[file]">) {
  const { file } = await context.params;
  const code = /^([A-Z]{2})\.svg$/.exec(file)?.[1];
  if (!code || !Object.hasOwn(flags, code)) {
    return new Response(null, { status: 404 });
  }
  return new Response(flags[code as keyof typeof flags], {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
