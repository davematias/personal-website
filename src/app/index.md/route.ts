import { markdownForPath } from "@/lib/llms";

export const dynamic = "force-static";

export function GET(): Response {
  const page = markdownForPath("/");
  if (!page) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(page.markdown, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}
