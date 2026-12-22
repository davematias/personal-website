# LLM-friendly outputs

Alongside technical SEO, the site exposes machine-readable Markdown so AI assistants and answer
engines can read the portfolio accurately. These files are generated from the same shared site
constants and content as the rendered pages, so they cannot drift from the HTML.

This complements search SEO rather than acting as a search ranking factor.

## Endpoints

| Endpoint         | Content type                   | Purpose                                                                                                      |
| ---------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `/llms.txt`      | `text/plain; charset=utf-8`    | Concise [llmstxt.org](https://llmstxt.org)-style index: H1 title, blockquote summary, H2 sections with links |
| `/llms-full.txt` | `text/plain; charset=utf-8`    | Complete deterministic Markdown corpus of the site content                                                   |
| `/index.md`      | `text/markdown; charset=utf-8` | Markdown alternative for the home page, including its canonical HTML URL                                     |

Indexable HTML pages advertise their Markdown alternate through `<link rel="alternate"
type="text/markdown">` metadata emitted from the shared SEO helpers. Production `robots.txt`
allows crawling without blocking AI user agents.

## Generation

Builders live in `src/lib/llms.ts` (`llmsIndex`, `llmsFullText`, `homeMarkdown`,
`markdownForPath`) and use the shared content in `src/content/home.ts` plus the SEO helpers in
`src/lib/seo.ts`. Route handlers in `src/app/llms.txt/route.ts`,
`src/app/llms-full.txt/route.ts`, and `src/app/index.md/route.ts` serve the outputs.

When new indexable pages are added, extend `markdownForPath`, `markdownPathFor`, and the llms
builders so the content stays represented.

## Validation

- Unit tests: `src/lib/llms.test.ts` (structure, canonical reference, determinism, sitemap parity)
  and `src/app/llms-routes.test.ts` (route handlers, status, content types).
- Live verification: `npm run verify:aws` checks `/llms.txt` and `/llms-full.txt` status, content
  type, H1 title, summary/core structure, canonical site links, and the `llms-full.txt` link.
