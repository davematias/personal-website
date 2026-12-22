# Provisionless API

The website's content backend is the existing Provisionless API deployed at
`https://dgm-api.provisionless.dev` (eu-central-1, Provisionless 0.5.0). The base URL is configured
through `PROVISIONLESS_API_URL`; it is never hardcoded in application code and is forwarded to the
build and Lambda environment by the deploy scripts.

## Configuration

| Variable                     | Example                                  | Notes                                                         |
| ---------------------------- | ---------------------------------------- | ------------------------------------------------------------- |
| `PROVISIONLESS_API_URL`      | `https://dgm-api.provisionless.dev`      | Public API base URL; validated by `src/lib/config.ts`         |
| `NEXT_PUBLIC_SITE_URL`       | `https://davematiasei.provisionless.dev` | Canonical site URL used for metadata and links                |
| `PROVISIONLESS_API_USERNAME` | `website-reader`                         | Server-only API account username (Lambda only, never browser) |
| `PROVISIONLESS_API_PASSWORD` | —                                        | Server-only API account password (Lambda only, never browser) |

Run a reachability check against the deployed API:

```bash
PROVISIONLESS_API_URL=https://dgm-api.provisionless.dev npm run check:api
# or
npm run check:api -- --url https://dgm-api.provisionless.dev
```

The check calls `GET /health` and expects HTTP `200` with `{"status":"ok"}`. To also verify
authenticated access through the typed API client:

```bash
PROVISIONLESS_API_URL=https://dgm-api.provisionless.dev \
PROVISIONLESS_API_USERNAME=website-reader \
PROVISIONLESS_API_PASSWORD=... \
  npm run check:api -- --auth
```

## Typed API client

Server-side content reads use the published
[`@provisionless/api-client`](https://www.npmjs.com/package/@provisionless/api-client) package
(`1.0.0`). Its generated OpenAPI types cover paths, request bodies, and responses, so the site does
not hand-write endpoint shapes or fetch calls.

`src/content/provisionless-client.ts` wraps `createApiClient` with a Node session adapter:

- `POST /auth/login` is sent with `PROVISIONLESS_API_USERNAME` / `PROVISIONLESS_API_PASSWORD`.
- The `provisionless_session` cookie from the login response is captured and sent on later requests.
- A `401` clears the session, signs in again once, and retries the request.
- Per-request timeouts (10 seconds by default), network failures, non-2xx responses, and malformed
  payloads become typed `ProvisionlessApiError` instances with a `code` (`configuration`,
  `network`, `timeout`, `http`, `unauthorized`, `malformed`) and optional HTTP `status`.
- Credentials remain server-only; they are never logged, returned in errors, or exposed through
  `NEXT_PUBLIC_` variables or the build environment.

Usage in server code:

```ts
import { createProvisionlessClient } from "@/content/provisionless-client";

const api = createProvisionlessClient();
const entries = await api.getContentEntries("profile");
```

### Local setup and credentials

Set `PROVISIONLESS_API_USERNAME` and `PROVISIONLESS_API_PASSWORD` in `.env.local` (or export them
in your shell) alongside `PROVISIONLESS_API_URL`.

In deployment, store them as GitHub Actions secrets so the deploy workflow forwards them only to
the website Lambda environment (not the build):

```bash
gh secret set PROVISIONLESS_API_USERNAME --repo davematias/personal-website
gh secret set PROVISIONLESS_API_PASSWORD --repo davematias/personal-website
```

Create a dedicated Provisionless user for the website in the Provisionless admin. Reading content
entries only needs an authenticated user, so a non-admin account is sufficient and least
privilege; keep admin credentials out of the site.

### Rotation

Rotate the website password in Provisionless, update the GitHub secret, and redeploy so the Lambda
environment receives the new value. A password change invalidates existing sessions; the client
re-authenticates automatically on the next request.

### Verification

```bash
npm run check:api -- --auth
```

The CLI checks `/health`, logs in with the configured credentials, verifies the session with
`GET /auth/me`, and prints the authenticated username without printing secrets.

## Endpoints

The live OpenAPI document is served at `GET /openapi.json` and Swagger UI at `GET /docs`.

### Public

| Method | Path            | Response                     | Notes                                      |
| ------ | --------------- | ---------------------------- | ------------------------------------------ |
| `GET`  | `/health`       | `200 {"status":"ok"}`        | Liveness check used by `npm run check:api` |
| `GET`  | `/openapi.json` | `200` OpenAPI 3.0.3 document | API reference                              |
| `GET`  | `/docs`         | `200` Swagger UI HTML        | Interactive documentation                  |

### Authentication and users

Session authentication uses the `provisionless_session` cookie. Unauthenticated requests to
protected routes return `401 {"error":"Unauthorized"}`.

| Method        | Path                  | Purpose                                         |
| ------------- | --------------------- | ----------------------------------------------- |
| `POST`        | `/auth/login`         | Sign in and set the session cookie              |
| `POST`        | `/auth/logout`        | Clear the session cookie                        |
| `GET`         | `/auth/me`            | Return the current user                         |
| `POST`        | `/auth/reset/request` | Request a password reset email                  |
| `POST`        | `/auth/reset/link`    | Create a shareable password reset link          |
| `POST`        | `/auth/reset/confirm` | Set a new password with a reset token           |
| `GET`, `POST` | `/users`              | List users (admin) / create a user (admin)      |
| `PATCH`       | `/users/{username}`   | Update profile fields, `isAdmin`, and `enabled` |

### Content types and entries

All content routes require an authenticated session cookie (`401` when missing or invalid, `403`
for admin-only schema operations). Successful content schemas are identified by `slug` and store a
`name` plus `fields`, each with `name`, `type` (`string` or `boolean`), and an optional `required`
flag. Entries belong to a content type and store `values` keyed by field name. Validation failures
return `400` with an `errors` array; unknown content types or entries return `404`.

| Method                 | Path                    | Purpose                                  |
| ---------------------- | ----------------------- | ---------------------------------------- |
| `GET`                  | `/content-types`        | List content schemas                     |
| `GET`, `PUT`, `DELETE` | `/content-types/{slug}` | Read, create/replace, or delete a schema |
| `GET`, `POST`          | `/content/{slug}`       | List entries or create an entry          |
| `GET`, `PUT`, `DELETE` | `/content/{slug}/{id}`  | Read, replace, or delete an entry        |

## Public-access decision

The existing deployment exposes only `/health`, `/openapi.json`, and `/docs` publicly. Every
content endpoint returns `401 Unauthorized` without a session, so the website reads published
content with **server-side authenticated requests** using the typed `@provisionless/api-client`
session wrapper described above. Credentials are supplied to the website Lambda as secrets and
never reach the browser. No new backend infrastructure or public content endpoint is provisioned
by this repository.
