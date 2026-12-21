# AGENTS.md

Guidelines for agents and contributors working in this repository. The repository is public:
everything committed here can be read by anyone.

## Architecture

The site is a single Next.js App Router application. Content comes from an existing custom
Provisionless API; the site is deployed to AWS Lambda behind CloudFront with Cloudflare DNS.

### Layers and folders

| Area                          | Location             | Responsibility                                                                                                                                            |
| ----------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes                        | `src/app/`           | App Router pages, layouts, metadata routes, and global styles. Pages compose sections and own route-level metadata; keep them thin.                       |
| Site components               | `src/components/`    | Reusable sections (hero, timeline, project card, header, footer). Server components by default; add `"use client"` only at the smallest interactive leaf. |
| Design primitives             | `src/components/ui/` | Accessible building blocks (button/link, container, card, badge, prose) and the light-only design tokens.                                                 |
| Content model and data access | `src/content/`       | Typed site content and the single server-side client that reads it from the Provisionless API.                                                            |
| Deployment infrastructure     | `infra/`             | TypeScript scripts that build, deploy, and verify the AWS/Cloudflare stack.                                                                               |
| CI and deployment automation  | `.github/workflows/` | Build checks and the OIDC-based deploy workflow.                                                                                                          |
| Documentation                 | `docs/`              | Deployment and operational guides.                                                                                                                        |

### Dependency direction

```text
src/app ──▶ src/components ──▶ src/components/ui
   │               │
   └───────────────┴──▶ src/content ──▶ Provisionless API
```

- Dependencies point one way. UI primitives never import sections, routes, or the content layer.
- Components receive content through typed props; they do not call `fetch` or the API directly.
- Only the content layer knows API URLs, endpoint paths, response shapes, caching, and error
  mapping. Route code and components consume its typed results.
- Keep server-only code out of client components, and never pass secrets to the browser.
- Deployment scripts are independent of the app runtime code and do not import UI modules.

## Clean code

- **Types:** strict TypeScript. Do not use `any`; prefer `unknown` with narrowing. Model domain
  data with explicit types from the content model rather than ad-hoc inline shapes.
- **Small and focused:** one component or pure helper per concern. Split a component when it gains a
  second responsibility or becomes hard to scan.
- **Server first:** render content on the server so it is present in the initial HTML. Client
  components are opt-in and kept small.
- **Pure logic:** put parsing, filtering, date formatting, metadata builders, and other logic in pure
  functions outside components so they can be unit tested directly.
- **Errors:** handle expected failures explicitly with typed results or errors. Never silently
  swallow errors; give users a graceful fallback instead of a blank page. Do not log secrets.
- **No dead code:** remove unused exports, styles, assets, and commented-out code. No console noise
  in production paths.
- **Accessibility:** use semantic landmarks and heading order (one `h1` per page), labelled controls,
  descriptive link text, image `alt` text, visible focus states, WCAG AA contrast, keyboard access,
  and reduced-motion support.
- **Tests:** test behavior and edge cases through public component or module APIs, including empty
  and error states. Tests use typed fixtures instead of calling the live API.
- **Comments:** explain why, constraints, or non-obvious decisions, not what the code already says.

## DRY and single sources of truth

- **Design tokens** live once with the Tailwind CSS 4 theme configuration; do not hardcode one-off
  colors, spacing, radii, or shadows in components.
- **UI primitives** are reused instead of reimplemented. New variants belong in the primitive.
- **Content types** are defined once in `src/content/` and shared by the data layer, pages, and
  tests. Do not duplicate field names or response shapes.
- **Content lives in the Provisionless API**, not in duplicated component copy or per-page arrays.
- **SEO** metadata, structured data, sitemap, and robots builders live in one module and are reused
  by every route.
- **Configuration** (environment variables, deploy resource names, domain settings) is read through
  one place per concern; deployment parameters come from CLI flags/environment, never hardcoded.
- **Extract on real reuse:** share code when the same logic or markup appears in multiple places or
  when a change would otherwise require edits in several files. Do not build generic abstractions
  or configuration layers for a single caller.
- **Tests** reuse fixtures and helpers instead of restating the same test setup in every file.

## Quality gates

Run before opening or updating a pull request:

```bash
npm run check   # oxlint, oxfmt --check, tsc --noEmit, vitest
npm run build   # production Next.js build
```

- CI runs the same checks on pull requests and pushes to `main`; keep `main` green.
- Add or update tests for new behavior, bug fixes, and edge cases (empty data, API errors, missing
  optional fields, unknown slugs).
- Update `README.md` and `docs/` when commands, environment variables, architecture, or deployment
  behavior change.
- Keep the dependency tree lean. Do not add a heavyweight UI, CSS, or state library for something a
  small local component or helper can do.

## Security and privacy

- Never commit secrets, tokens, credentials, or private data. Use environment variables locally,
  GitHub repository variables, and GitHub Actions secrets.
- Deployment uses GitHub OIDC to assume an AWS role and a Cloudflare API token stored as a secret;
  never store long-lived AWS access keys.
- Only non-sensitive values may use the `NEXT_PUBLIC_` prefix; anything secret stays server-side.
- Do not link to, quote, or mention any private planning repository in this public repository.
- Treat all portfolio content and assets as public and safe to publish.
