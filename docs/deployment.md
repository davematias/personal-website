# Deployment

The personal website is deployed as a server-rendered Next.js application on AWS, following the
same Lambda-based stack used by the Provisionless website. A small TypeScript program under
`infra/` builds the site with [OpenNext](https://opennext.js.org/aws) and provisions an S3 assets
bucket, Lambda Function URL origins, CloudFront, an ACM certificate, and Cloudflare DNS.

## What gets provisioned

All resources are tagged `personal-website:managed=true` and `personal-website:app=personal-website`.

| Resource                | Name                                                                                 | Notes                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| S3 assets bucket        | `personal-website-assets-<account-id>`                                               | Static assets under `_assets/`, OpenNext cache under `_cache/`                                   |
| Lambda role             | `personal-website-lambda-role`                                                       | Basic execution plus S3, DynamoDB, SQS, and invalidation access                                  |
| Lambda functions        | `personal-website-server`, `personal-website-image`, `personal-website-revalidation` | arm64, Node.js 26 (`nodejs26.x`), IAM-authenticated Function URLs                                |
| DynamoDB tag cache      | `personal-website-tag-cache`                                                         | OpenNext tag cache with the `revalidate` index                                                   |
| SQS FIFO queues         | `personal-website-revalidation.fifo`, `personal-website-revalidation-dlq.fifo`       | Revalidation queue with DLQ after 5 receives                                                     |
| ACM certificate         | requested in `us-east-1` for the canonical and alternate hosts                       | DNS-validated through Cloudflare; reused on later deploys                                        |
| CloudFront function     | `personal-website-redirect`                                                          | 301 from the alternate host to the canonical host                                                |
| CloudFront distribution | comment `personal-website`                                                           | Aliases for both hosts, OpenNext cache behaviors, ACM certificate, security headers from Next.js |
| Cloudflare DNS          | CNAMEs for the canonical and alternate hosts                                         | DNS-only (proxying off) pointing at the CloudFront domain                                        |

The deploy also writes the ACM validation CNAMEs to Cloudflare and waits for the certificate to be
issued and the distribution to reach `Deployed`.

## Parameters

The deploy is parameterized by domain, canonical host, AWS account, and AWS region. Flags override
the environment fallbacks.

| Option                      | Environment fallback               | Purpose                                                                                                      |
| --------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `--domain <host>`           | `WEBSITE_DOMAIN`                   | Site domain, e.g. `example.com` or `portfolio.example.com`; Cloudflare zone is the domain or active parent   |
| `--canonical-host <host>`   | `WEBSITE_CANONICAL_HOST`           | Host that serves the site: `<domain>` or `www.<domain>`; defaults to the domain                              |
| `--region <region>`         | `AWS_REGION`, `WEBSITE_AWS_REGION` | Region for Lambda, S3, DynamoDB, and SQS; defaults to `us-east-1`. CloudFront and ACM always use `us-east-1` |
| `--account-id <id>`         | `WEBSITE_AWS_ACCOUNT_ID`           | Optional guard: deploy fails if the AWS credentials belong to a different account                            |
| `--cloudflare-zone-id <id>` | `CLOUDFLARE_ZONE_ID`               | Optional zone id; looked up from the domain using the token when omitted                                     |
| `--dry-run`                 | —                                  | Print the plan without changing AWS or DNS; needs no credentials                                             |
| `--skip-build`              | —                                  | Deploy using the existing `.open-next` output                                                                |

`CLOUDFLARE_API_TOKEN` is required for real deploys and is never committed. The alternate host is
derived automatically: an apex canonical host redirects `www.<domain>`, and a `www.<domain>`
canonical host redirects the apex.

## Environment variables

The deploy script passes public runtime variables to both the OpenNext build and the website
Lambda environment (blank values are omitted):

| Variable                               | Purpose                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                 | Canonical site URL; set automatically to `https://<canonical-host>`                                           |
| `PROVISIONLESS_API_URL`                | Public base URL of the existing Provisionless content API                                                     |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Google Search Console HTML-tag verification token (optional)                                                  |
| `NEXT_PUBLIC_BING_SITE_VERIFICATION`   | Bing Webmaster Tools HTML-tag verification token (optional)                                                   |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID`        | GA4 measurement ID (`G-...`), production + consent only; fed from `WEBSITE_GA_MEASUREMENT_ID` in the workflow |

Do not put secrets in these variables: values are available in browser and Lambda output. Keep
local secrets in `.env.local` or your shell environment.

Server-only Provisionless API credentials (`PROVISIONLESS_API_USERNAME` and
`PROVISIONLESS_API_PASSWORD`) are never included in the build environment. The GitHub Actions
deploy workflow forwards them from repository secrets to the website Lambda environment only. See
[api.md](api.md) for client usage, least-privilege account setup, rotation, and authenticated
health checks.

## One-time AWS setup

The deployment workflow authenticates to AWS with GitHub OIDC; there are no AWS access keys in the
repository. Create the GitHub OIDC provider once per account if it does not already exist:

```bash
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com \
  --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1
```

Create the deploy role with the `main` branch subject for this repository. This repository uses
immutable OIDC subject claims; check the prefix rather than guessing:

```bash
gh api repos/davematias/personal-website/actions/oidc/customization/sub --jq .sub_claim_prefix
# repo:davematias@743771/personal-website@<id>
```

`trust-policy.json` (replace `<account-id>` and use the prefix reported above; if the API reports
`"use_immutable_subject": false`, use `repo:davematias/personal-website` instead):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<account-id>:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:davematias@743771/personal-website@<id>:ref:refs/heads/main"
        }
      }
    }
  ]
}
```

Attach `PowerUserAccess` (it covers CloudFront, ACM, Lambda, S3, DynamoDB, SQS, and STS), then add
the inline policy for the narrow IAM operations the deploy performs — creating and maintaining only
`personal-website-lambda-role` and passing it to Lambda:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ManageWebsiteLambdaRole",
      "Effect": "Allow",
      "Action": [
        "iam:GetRole",
        "iam:CreateRole",
        "iam:TagRole",
        "iam:AttachRolePolicy",
        "iam:PutRolePolicy"
      ],
      "Resource": "arn:aws:iam::<account-id>:role/personal-website-lambda-role"
    },
    {
      "Sid": "PassWebsiteLambdaRoleToLambda",
      "Effect": "Allow",
      "Action": "iam:PassRole",
      "Resource": "arn:aws:iam::<account-id>:role/personal-website-lambda-role",
      "Condition": {
        "StringEquals": { "iam:PassedToService": "lambda.amazonaws.com" }
      }
    }
  ]
}
```

```bash
aws iam create-role \
  --role-name personal-website-deploy \
  --assume-role-policy-document file://trust-policy.json
aws iam attach-role-policy \
  --role-name personal-website-deploy \
  --policy-arn arn:aws:iam::aws:policy/PowerUserAccess
aws iam put-role-policy \
  --role-name personal-website-deploy \
  --policy-name personal-website-deploy \
  --policy-document file://website-deploy-policy.json
```

The deploy creates real resources that stay in the account; there is no teardown command. Choose
the production AWS account and region deliberately and attach a budget alert.

## Domain, DNS, and certificate

1. Buy the domain through Cloudflare Registrar (or point an existing domain's nameservers at
   Cloudflare) so the domain is an **Active** zone in Cloudflare.
2. Remove any parking A/AAAA/CNAME records on the apex or `www` that conflict with the site; the
   deploy replaces conflicting A/AAAA/CNAME records on the canonical and alternate hosts.
3. Create a Cloudflare API token at **My Profile → API Tokens → Create Custom Token** with:
   - **Zone → Zone → Read**
   - **Zone → DNS → Edit**
   - Zone Resources: include only the site's zone.
4. Store the token as the repository secret (it is never committed):

   ```bash
   gh secret set CLOUDFLARE_API_TOKEN --repo davematias/personal-website
   ```

   Also store the server-only Provisionless API credentials used by the website Lambda:

   ```bash
   gh secret set PROVISIONLESS_API_USERNAME --repo davematias/personal-website
   gh secret set PROVISIONLESS_API_PASSWORD --repo davematias/personal-website
   ```

5. Configure the repository variables:

   ```bash
   gh variable set WEBSITE_DOMAIN --repo davematias/personal-website --body example.com
   gh variable set WEBSITE_CANONICAL_HOST --repo davematias/personal-website --body example.com
   gh variable set WEBSITE_AWS_REGION --repo davematias/personal-website --body us-east-1
   gh variable set WEBSITE_AWS_ROLE_ARN --repo davematias/personal-website \
     --body arn:aws:iam::<account-id>:role/personal-website-deploy
   gh variable set PROVISIONLESS_API_URL --repo davematias/personal-website \
     --body https://api.example.com
   # Optional SEO verification tokens:
   gh variable set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION --repo davematias/personal-website --body <token>
   gh variable set NEXT_PUBLIC_BING_SITE_VERIFICATION --repo davematias/personal-website --body <token>
   # Optional consent-gated GA4 analytics:
   gh variable set WEBSITE_GA_MEASUREMENT_ID --repo davematias/personal-website --body G-XXXXXXXXXX
   ```

GA4 setup, consent behavior, events, CSP, and verification are documented in
[analytics.md](analytics.md).

The deploy requests an ACM certificate in `us-east-1` covering the canonical and alternate hosts,
writes the validation CNAMEs to Cloudflare, waits for issuance, then creates the CloudFront
distribution and points both hosts at it with DNS-only (grey cloud) CNAME records. Proxying stays
off so CloudFront handles TLS and the canonical-host redirect.

Only the site host and its `www` alternate (or the apex and `www`) are managed by this deployment.
A subdomain such as `portfolio.example.com` works too: Cloudflare zone lookup walks up to the active
parent zone (`example.com`), and the deploy manages `portfolio.example.com` and
`www.portfolio.example.com` in that zone. Other subdomains are separate deployments: point them at
their own CloudFront distribution or API Gateway custom domain using DNS-only records and their own
ACM certificates.

### Supplying the domain later

No code changes are needed if the domain changes or is purchased later: set `WEBSITE_DOMAIN`,
`WEBSITE_CANONICAL_HOST`, and (if needed) `WEBSITE_AWS_REGION` to the new values, then run the
deploy. The site is rebuilt with the new `NEXT_PUBLIC_SITE_URL`, a certificate is requested for the
new hosts, and Cloudflare records are upserted in the new zone. The old zone's records and
certificate are not deleted automatically.

## Deploying

### From GitHub Actions (recommended)

Workflow: `.github/workflows/deploy-website.yml` (**Actions → Deploy website → Run workflow**).

1. Choose the **main** branch. The job refuses to run from any other branch, and the deploy role
   trusts only `main`.
2. Optionally override `domain`, `canonical_host`, or `region` for this run; empty inputs fall back
   to the `WEBSITE_*` repository variables.

The workflow validates the configuration, installs dependencies, assumes `WEBSITE_AWS_ROLE_ARN`
through OIDC (no stored AWS access keys), builds the OpenNext bundle with `NEXT_PUBLIC_SITE_URL`
set to the canonical URL and the Provisionless API and verification variables from repository
variables, deploys the Lambda stack, and runs the live verification. Verification failures fail the
workflow. A `deploy-website` concurrency group prevents overlapping deploys, and re-running updates
the existing stack safely. It only runs on `workflow_dispatch`; it never runs on pull requests or
forks, so the Cloudflare token is not exposed to untrusted code. To roll back, revert the change on
`main` and run the workflow again.

### Manually from a checkout

Configure AWS credentials with permission to deploy into the target account (for example
`AWS_PROFILE`), export `CLOUDFLARE_API_TOKEN` and `PROVISIONLESS_API_URL`, and from the repository
root:

```bash
npm ci
npm run deploy:aws -- \
  --domain example.com \
  --canonical-host example.com \
  --region us-east-1
```

The script builds the site with `NEXT_PUBLIC_SITE_URL=https://<canonical-host>` before deploying
unless `--skip-build` is passed. To build and deploy as separate steps:

```bash
NEXT_PUBLIC_SITE_URL=https://example.com \
PROVISIONLESS_API_URL=https://api.example.com \
  npm run build:lambda

npm run deploy:aws -- \
  --domain example.com --canonical-host example.com --region us-east-1 --skip-build
```

Pass `--account-id <id>` to assert the expected account, and `--cloudflare-zone-id <id>` to skip
the zone lookup. A local dry-run does not need AWS or Cloudflare credentials:

```bash
npm run deploy:aws -- \
  --domain example.com --canonical-host example.com --region us-east-1 \
  --account-id 123456789012 --dry-run --skip-build
```

## Verification

Live verification checks over HTTPS that:

- `/`, `/experience`, `/projects`, and `/styleguide` return `200` with a non-empty body,
- every response carries the security headers configured in `src/lib/security-headers.ts`
  (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`,
  `Strict-Transport-Security`, `Permissions-Policy`),
- the home page has title, description, canonical URL, complete Open Graph/Twitter metadata, and
  valid `Person`, `WebSite`, and `ProfilePage` JSON-LD,
- `/styleguide` is marked `noindex`,
- `/sitemap.xml` lists the canonical home URL and `/robots.txt` allows crawling and references it,
- `/llms.txt` and `/llms-full.txt` return `text/plain` with the expected LLM index/corpus structure,
- 404 responses are `noindex`,
- configured search-console verification meta tags match,
- when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is configured, the CSP includes only the GA4 origins and
  does not include them otherwise, and
- `https://www.<domain>/` and `https://www.<domain>/?from=alternate` return `301` to the same path
  and query on the canonical host.

```bash
npm run verify:aws -- \
  --domain example.com --canonical-host example.com --wait-seconds 180
```

To check a local production build, pass `--url`:

```bash
npm run build
npm run start -- -p 3100 &
npm run verify:aws -- --url http://localhost:3100
```

`--url` skips the alternate-host redirect checks unless `--domain` and `--canonical-host` are also
supplied. `--fetch-url <url>` sends requests to a local server while still expecting canonical,
sitemap, and redirect URLs for the configured domain.

## SEO measurement and performance

- **Lighthouse CI:** `.github/workflows/lighthouse.yml` runs mobile Lighthouse budgets on every
  pull request and push to `main` using `.lighthouserc.json` (Performance, Accessibility, Best
  Practices, SEO ≥ 95; LCP ≤ 2.5s; CLS ≤ 0.1; TBT ≤ 200ms as the lab INP proxy). Local command:
  ```bash
  NEXT_PUBLIC_SITE_URL=https://davematiasei.provisionless.dev npm run build
  NEXT_PUBLIC_SITE_URL=https://davematiasei.provisionless.dev npx lhci autorun
  ```
- **Google Search Console + Bing Webmaster Tools:** set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and
  `NEXT_PUBLIC_BING_SITE_VERIFICATION` repository variables, redeploy, verify the properties, and
  submit `https://davematiasei.provisionless.dev/sitemap.xml` in both tools.
- The off-page and launch steps (profile links, consistent name/role/photo, `sameAs`, baseline
  measurement) are tracked in [seo-launch-checklist.md](seo-launch-checklist.md).

## Retry and rollback

The deployment is idempotent and safe to re-run:

- Existing buckets, roles, DynamoDB tables, queues, and CloudFront functions/distributions are
  reused and updated in place; the CloudFront distribution is matched by its `personal-website`
  comment.
- An issued or pending ACM certificate for the same host pair is reused and its validation records
  are re-applied. If certificate validation or a distribution update is still in progress, re-run
  the deploy or command; it continues from the existing resources.
- Cloudflare records are upserted by host, so repeated runs do not create duplicates.
- If a run fails partway through, fix the reported error (permissions, token scope, conflicting DNS
  records) and run it again. Nothing needs to be cleaned up first.

To roll back, revert the offending commit on `main` (or check out the previous good commit locally)
and run the deploy again. Lambda code, static assets, and the distribution configuration are updated
in place; the previous deployment stays live until the update completes. Old hashed static assets in
S3 remain in the bucket but are unreferenced by the new build.
