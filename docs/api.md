# Provisionless API

The website's content backend is the existing Provisionless API deployed at
`https://dgm-api.provisionless.dev` (eu-central-1, Provisionless 0.5.0). The base URL is configured
through `PROVISIONLESS_API_URL`; it is never hardcoded in application code and is forwarded to the
build and Lambda environment by the deploy scripts.

## Configuration

| Variable                | Example                                  | Notes                                                 |
| ----------------------- | ---------------------------------------- | ----------------------------------------------------- |
| `PROVISIONLESS_API_URL` | `https://dgm-api.provisionless.dev`      | Public API base URL; validated by `src/lib/config.ts` |
| `NEXT_PUBLIC_SITE_URL`  | `https://davematiasei.provisionless.dev` | Canonical site URL used for metadata and links        |

Run a reachability check against the deployed API:

```bash
PROVISIONLESS_API_URL=https://dgm-api.provisionless.dev npm run check:api
# or
npm run check:api -- --url https://dgm-api.provisionless.dev
```

The check calls `GET /health` and expects HTTP `200` with `{"status":"ok"}`.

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

## Public-access gap

The existing deployment exposes only `/health`, `/openapi.json`, and `/docs` publicly. Every
content endpoint returns `401 Unauthorized` without an admin session, so the website cannot read
published content over HTTPS without credentials yet. This blocks the public content integration
until a direction is chosen:

1. **Add public read endpoints** to the Provisionless API (for example read-only public content
   routes or a public flag on content types), then redeploy the API and consume those routes from
   the website.
2. **Build-time content fetch** — fetch content during the deploy build using Provisionless admin
   credentials stored as a GitHub Actions secret, emitting static content into the site.
3. **Server-side authenticated fetch** — supply credentials to the website Lambda as secrets.

The website will not provision new backend infrastructure here; this gap is recorded for a product
decision in the Provisionless API.
