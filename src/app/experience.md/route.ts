import { getSiteContent } from "@/content/site-content";
import { markdownForPath } from "@/lib/llms";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const content = await getSiteContent();
  const page = markdownForPath("/experience", content);
  if (!page) {
    return new Response("Not found\n", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  return new Response(page.markdown, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}
