# Personal Website

Personal portfolio website for David Matias.

A lean, light-themed Next.js site whose content is served by a custom
[Provisionless](https://github.com/davematias/provisionless) API and deployed on AWS Lambda and
CloudFront, with DNS managed through Cloudflare.

## Stack

- [Next.js 16](https://nextjs.org) (App Router) on [Node.js 26](https://nodejs.org)
- React 19, strict TypeScript, and Tailwind CSS 4
- oxlint, oxfmt, and Vitest

## Repository layout

```text
personal-website/
├── src/app/            # App Router pages, layouts, global styles, and styleguide
├── src/components/ui/  # Light design-system primitives
├── infra/              # AWS/Cloudflare deploy and verification scripts
├── docs/               # Deployment and operational documentation
├── next.config.ts      # Next.js configuration
├── open-next.config.ts # OpenNext Lambda build configuration
├── vitest.config.ts    # Unit test configuration
└── package.json        # Scripts and dependencies
```

## Prerequisites

- Node.js 26 (pinned in `.nvmrc`) and npm 11 or newer
- [nvm](https://github.com/nvm-sh/nvm) or any Node version manager that reads `.nvmrc`

## Local development

```bash
nvm use
npm install
npm run dev
```

The site runs at http://localhost:3000.

## Scripts

| Command                  | Purpose                                           |
| ------------------------ | ------------------------------------------------- |
| `npm run dev`            | Start the Next.js development server              |
| `npm run build`          | Create a production build                         |
| `npm run build:lambda`   | Build the OpenNext Lambda bundle                  |
| `npm run start`          | Serve the production build                        |
| `npm run deploy:aws`     | Deploy to AWS and Cloudflare DNS                  |
| `npm run verify:aws`     | Verify the deployed or local site over HTTP       |
| `npm run check:api`      | Check the Provisionless API health endpoint       |
| `npm run lint`           | Run oxlint                                        |
| `npm run format`         | Format files with oxfmt                           |
| `npm run format:check`   | Check formatting without writing                  |
| `npm run icons:generate` | Regenerate favicon and app icon assets            |
| `npm run typecheck`      | Run the TypeScript compiler with no emit          |
| `npm run test`           | Run the Vitest test suite                         |
| `npm run check`          | Run lint, format check, typecheck, and unit tests |

Run `npm run check` and `npm run build` before opening a pull request.

## Environment variables

No environment variables are required by the current scaffold. Deployment and runtime variables:

| Variable                               | Purpose                                                     |
| -------------------------------------- | ----------------------------------------------------------- |
| `PROVISIONLESS_API_URL`                | Public base URL of the existing Provisionless content API   |
| `NEXT_PUBLIC_SITE_URL`                 | Canonical site URL (set automatically by the deploy script) |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Google Search Console verification token (optional)         |
| `NEXT_PUBLIC_BING_SITE_VERIFICATION`   | Bing Webmaster Tools verification token (optional)          |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID`        | GA4 measurement ID (optional, production + consent only)    |
| `PROVISIONLESS_API_USERNAME`           | Server-only API username (Lambda only, never browser)       |
| `PROVISIONLESS_API_PASSWORD`           | Server-only API password (Lambda only, never browser)       |

See [docs/api.md](docs/api.md) for the Provisionless API contract, [docs/deployment.md](docs/deployment.md) for deployment setup and commands, [docs/analytics.md](docs/analytics.md) for consent-gated GA4 analytics, [docs/llms.md](docs/llms.md) for the LLM-friendly outputs, and [docs/seo-launch-checklist.md](docs/seo-launch-checklist.md) for the launch checklist.

## Deployment

The site is built with OpenNext and deployed to AWS Lambda behind CloudFront, with an ACM
certificate and Cloudflare DNS for the custom domain. Deployments use GitHub Actions with OIDC and
keep credentials out of the repository. See [docs/deployment.md](docs/deployment.md) for the
deployment documentation.
