import { getSiteContent } from "@/content/site-content";
import { llmsFullText } from "@/lib/llms";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const content = await getSiteContent();
  return new Response(llmsFullText(content), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
