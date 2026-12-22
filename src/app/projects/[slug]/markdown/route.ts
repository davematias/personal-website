import { getSiteContent } from "@/content/site-content";
import { markdownForPath } from "@/lib/llms";

export const dynamic = "force-dynamic";

export interface ProjectMarkdownContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: ProjectMarkdownContext): Promise<Response> {
  const { slug } = await context.params;
  const content = await getSiteContent();
  const page = markdownForPath(`/projects/${slug}`, content);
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
