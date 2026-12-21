# Deployment

The personal website is deployed as a server-rendered Next.js application on AWS, following the
same Lambda-based stack used by the Provisionless website.

## Target architecture

- OpenNext build output packaged as AWS Lambda functions (arm64, Node.js 26 runtime)
- S3 bucket for static assets and OpenNext cache
- CloudFront distribution with an ACM certificate and a canonical-host redirect
- Cloudflare DNS records for the custom domain
- GitHub Actions deployment from `main` using AWS OIDC and a Cloudflare API token stored as a
  repository secret

Detailed setup steps, CLI options, environment variables, verification, and rollback procedures
will be documented here as the deployment infrastructure is implemented.
