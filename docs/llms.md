# LLM-friendly outputs

Alongside technical SEO, the site exposes machine-readable Markdown so AI assistants and answer
engines can read the portfolio accurately. These files are generated from the same shared site
constants and content as the rendered pages, so they cannot drift from the HTML.

This complements search SEO rather than acting as a search ranking factor.

## Endpoints

| Endpoint              | Content type                   | Purpose                                                                                                                                   |
| --------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `/llms.txt`           | `text/plain; charset=utf-8`    | Concise [llmstxt.org](https://llmstxt.org)-style index with Pages, Profile, Experience, Projects, Contact, and Full content sections      |
| `/llms-full.txt`      | `text/plain; charset=utf-8`    | Complete deterministic Markdown corpus of profile, about, experience, skills, certifications, languages, interests, projects, and contact |
| `/index.md`           | `text/markdown; charset=utf-8` | Markdown alternative for the home page, including its canonical HTML URL                                                                  |
| `/experience.md`      | `text/markdown; charset=utf-8` | Markdown alternative for `/experience`                                                                                                    |
| `/projects.md`        | `text/markdown; charset=utf-8` | Markdown alternative for `/projects`                                                                                                      |
| `/projects/[slug].md` | `text/markdown; charset=utf-8` | Markdown alternative for each project case study (rewritten to the project markdown handler)                                              |

All outputs are generated at request time from `getSiteContent()` (the authenticated Provisionless
content repository) and the shared SEO helpers, so they stay in sync with the rendered HTML pages
and sitemap. Indexable HTML pages advertise their Markdown alternate through `<link rel="alternate"
type="text/markdown">` metadata emitted from `pageMetadata`. Production `robots.txt` allows
crawling without blocking AI user agents.

## Generation

Builders live in `src/lib/llms.ts` (`llmsIndex`, `llmsFullText`, `homeMarkdown`,
`experienceMarkdown`, `projectsMarkdown`, `projectMarkdown`, `markdownForPath`) and take the typed
`SiteContent` from `src/content/site-content.ts` plus the SEO helpers in `src/lib/seo.ts`. Route
handlers in `src/app/llms.txt/route.ts`, `src/app/llms-full.txt/route.ts`,
`src/app/index.md/route.ts`, `src/app/experience.md/route.ts`, `src/app/projects.md/route.ts`, and
`src/app/projects/[slug]/markdown/route.ts` (rewritten from `/projects/:slug.md`) serve the outputs
dynamically with runtime API credentials.

The sitemap is also generated dynamically from `getSiteContent()` and includes indexable project
case-study URLs. When new indexable pages are added, extend `markdownForPath`, `markdownPathFor`,
and the llms builders so the content stays represented.

## Validation

- Unit tests: `src/lib/llms.test.ts` (structure, canonical reference, determinism, sitemap parity)
  and `src/app/llms-routes.test.ts` (route handlers, status, content types).
- Live verification: `npm run verify:aws` checks `/llms.txt` and `/llms-full.txt` status, content
  type, H1 title, summary/core structure, canonical site links, and the `llms-full.txt` link.
